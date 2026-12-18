'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  Database,
  GitBranch,
  Layers,
  Lock,
  Moon,
  Network,
  Play,
  ShieldCheck,
  Sun,
  Terminal,
  X,
} from 'lucide-react';
import { api } from '../lib/api';

const PREVIEW_TRACES = [
  {
    req: 'FR-01',
    title: 'OAuth 2.0 & AES-256-GCM Token Vault',
    node: 'AuthController / BandMemberGuard',
    commit: 'fa2423c',
    ci: 'Verified · 102 unit',
    status: 'verified',
  },
  {
    req: 'FR-04',
    title: 'Selective GitHub Tree & Workflow Sync',
    node: 'GithubService / Octokit',
    commit: 'fef749d',
    ci: 'Passed · 5 E2E',
    status: 'verified',
  },
  {
    req: 'FR-07',
    title: 'Human-Gated AI Task & Sprint Approval',
    node: 'IntelligenceOrchestrator',
    commit: '996737c',
    ci: 'Approval Required',
    status: 'review',
  },
];

export default function LandingPage() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [user, setUser] = useState<any | null>(null);
  const [backendHealthy, setBackendHealthy] = useState<boolean | null>(null);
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
    const activeTheme = saved === 'light' ? 'light' : 'dark';
    setTheme(activeTheme);
    document.documentElement.setAttribute('data-theme', activeTheme);
    checkAuth();
    checkHealth();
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

  async function checkHealth() {
    try {
      const base =
        process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/?$/, '') || 'http://localhost:4000';
      const res = await fetch(`${base}/health`);
      setBackendHealthy(res.ok);
    } catch {
      setBackendHealthy(false);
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
        isDark ? 'bg-[#080912] text-[#F8FAFC]' : 'bg-[#F5F7FA] text-[#111827]'
      }`}
    >
      {/* Top Navbar */}
      <header
        className={`relative z-30 w-full border-b ${
          isDark
            ? 'border-[rgba(139,92,246,0.14)] bg-[#080912]/90 backdrop-blur-md'
            : 'border-[rgba(17,24,39,0.08)] bg-white/90 backdrop-blur-md'
        }`}
      >
        <div className="max-w-[1320px] mx-auto px-6 md:px-10 h-18 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 focus:outline-none">
            <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#8B5CF6] to-[#6366F1] flex items-center justify-center text-white font-bold text-sm shadow-sm shadow-violet-500/30">
              W
            </span>
            <span className="font-semibold text-base tracking-tight">WEday</span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm">
            <a
              href="#architecture-preview"
              className={`transition-colors ${
                isDark ? 'text-[#94A3B8] hover:text-white' : 'text-[#4B5565] hover:text-[#111827]'
              }`}
            >
              Product
            </a>
            <a
              href="#features"
              className={`transition-colors ${
                isDark ? 'text-[#94A3B8] hover:text-white' : 'text-[#4B5565] hover:text-[#111827]'
              }`}
            >
              Features
            </a>
            <button
              onClick={() => setIsAboutOpen(true)}
              className={`transition-colors ${
                isDark ? 'text-[#94A3B8] hover:text-white' : 'text-[#4B5565] hover:text-[#111827]'
              }`}
            >
              Architecture
            </button>
            <Link
              href="/workspace"
              className={`transition-colors ${
                isDark ? 'text-[#94A3B8] hover:text-white' : 'text-[#4B5565] hover:text-[#111827]'
              }`}
            >
              Workspace
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <button
              onClick={toggleTheme}
              title={isDark ? 'Switch to light theme' : 'Switch to obsidian dark theme'}
              className={`h-9 w-9 rounded-full border flex items-center justify-center transition-colors ${
                isDark
                  ? 'border-[rgba(255,255,255,0.1)] bg-[#10121E] text-[#94A3B8] hover:text-white'
                  : 'border-[rgba(17,24,39,0.1)] bg-white text-[#4B5565] hover:text-[#111827]'
              }`}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {user ? (
              <Link
                href="/workspace"
                className="h-9 px-5 rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#6D28D9] hover:from-[#7C3AED] hover:to-[#5B21B6] text-white text-xs font-semibold flex items-center gap-2 shadow-sm shadow-violet-500/25 transition-all"
              >
                <span>Open Workspace ({user.username})</span>
              </Link>
            ) : (
              <button
                onClick={() => setIsGithubLoginOpen(true)}
                className="h-9 px-5 rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#6D28D9] hover:from-[#7C3AED] hover:to-[#5B21B6] text-white text-xs font-semibold shadow-sm shadow-violet-500/25 transition-all"
              >
                Get Started
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Hero Split Layout */}
      <main className="relative flex-1 overflow-hidden">
        <div className="relative z-10 max-w-[1320px] mx-auto px-6 md:px-10 pt-12 md:pt-20 pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Copy & CTA */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#8B5CF6]/30 bg-[#8B5CF6]/10 text-[#A78BFA] text-xs font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-[#22D3EE]" />
                <span>WEday · AI-Powered Software Workspace</span>
              </div>

              <h1 className="text-4xl sm:text-5xl md:text-[58px] font-semibold tracking-[-0.03em] leading-[1.05]">
                Build Smarter.
                <br />
                Develop{' '}
                <span className="text-[#A78BFA]">Together.</span>
              </h1>

              <p
                className={`text-base sm:text-lg leading-relaxed max-w-xl ${
                  isDark ? 'text-[#94A3B8]' : 'text-[#4B5565]'
                }`}
              >
                An AI-powered workspace for modern software teams — plan, build, test and ship with complete requirement-to-code traceability.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3.5">
                {user ? (
                  <Link
                    href="/workspace"
                    className="h-11 px-6 rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#6D28D9] hover:from-[#7C3AED] hover:to-[#5B21B6] text-white text-sm font-semibold flex items-center gap-2 shadow-lg shadow-violet-900/30 transition-all"
                  >
                    <span>Open Workspace</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                ) : (
                  <button
                    onClick={() => setIsGithubLoginOpen(true)}
                    className="h-11 px-6 rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#6D28D9] hover:from-[#7C3AED] hover:to-[#5B21B6] text-white text-sm font-semibold flex items-center gap-2 shadow-lg shadow-violet-900/30 transition-all"
                  >
                    <span>Start for Free</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}

                <Link
                  href="/workspace"
                  className={`h-11 px-5 rounded-full text-sm font-medium border flex items-center gap-2 transition-colors ${
                    isDark
                      ? 'bg-[#10121E] hover:bg-[#171B2C] border-[rgba(255,255,255,0.12)] text-[#F8FAFC]'
                      : 'bg-white hover:bg-[#ECEFF4] border-[rgba(17,24,39,0.12)] text-[#111827]'
                  }`}
                >
                  <Play className="w-3.5 h-3.5 text-[#A78BFA]" />
                  <span>Explore Demo</span>
                </Link>
              </div>

              {/* Access Links */}
              <div
                className={`flex flex-wrap items-center gap-4 text-xs ${
                  isDark ? 'text-[#64748B]' : 'text-[#6B7487]'
                }`}
              >
                <span>Direct sign-in:</span>
                <button
                  onClick={() => setIsGithubLoginOpen(true)}
                  className={`underline underline-offset-4 transition-colors ${
                    isDark ? 'hover:text-white' : 'hover:text-[#111827]'
                  }`}
                >
                  GitHub account
                </button>
                <button
                  onClick={() => setIsGoogleLoginOpen(true)}
                  className={`underline underline-offset-4 transition-colors ${
                    isDark ? 'hover:text-white' : 'hover:text-[#111827]'
                  }`}
                >
                  Google OAuth
                </button>
                <button
                  onClick={() => setIsDevLoginOpen(true)}
                  className={`font-mono underline underline-offset-4 transition-colors ${
                    isDark ? 'hover:text-white' : 'hover:text-[#111827]'
                  }`}
                >
                  Local dev session
                </button>
              </div>

              {/* Real Capability & Live Health Strip */}
              <div
                className={`pt-6 border-t grid grid-cols-3 gap-4 ${
                  isDark ? 'border-[rgba(255,255,255,0.08)]' : 'border-[rgba(17,24,39,0.08)]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#8B5CF6]/12 border border-[#8B5CF6]/25 flex items-center justify-center text-[#A78BFA] shrink-0">
                    <Cpu className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold tabular-nums">8 Agents</p>
                    <p className="text-[11px] text-[#94A3B8]">Human-gated AI</p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#22D3EE]/12 border border-[#22D3EE]/25 flex items-center justify-center text-[#22D3EE] shrink-0">
                    <Lock className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">AES-256</p>
                    <p className="text-[11px] text-[#94A3B8]">Encrypted vault</p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#22C55E]/12 border border-[#22C55E]/25 flex items-center justify-center text-[#22C55E] shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">
                      {backendHealthy === null
                        ? 'Checking...'
                        : backendHealthy
                        ? 'API Online'
                        : 'Offline'}
                    </p>
                    <p className="text-[11px] text-[#94A3B8]">Live telemetry</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Interactive Architecture & Workspace Preview Frame */}
            <div id="architecture-preview" className="lg:col-span-6 relative">
              <div
                className={`rounded-2xl border p-5 md:p-6 shadow-2xl relative overflow-hidden ${
                  isDark
                    ? 'bg-[#10121E] border-[rgba(139,92,246,0.28)] shadow-[0_24px_80px_rgba(88,28,135,0.22)]'
                    : 'bg-white border-[rgba(17,24,39,0.12)] shadow-xl'
                }`}
              >
                {/* Floating Project Healthy Pill matching Reference */}
                <div className="flex items-center justify-between pb-4 mb-5 border-b border-[rgba(255,255,255,0.08)]">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444]/80" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]/80" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E]/80" />
                    <span className="ml-2 text-xs font-mono text-[#94A3B8]">
                      Architecture Studio · Live Graph
                    </span>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-[#22C55E]/15 border border-[#22C55E]/35 text-[#22C55E] text-[11px] font-medium flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Project Healthy</span>
                  </span>
                </div>

                {/* Node Graph Hierarchy matching Tablet Preview */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                  {/* Left Node */}
                  <div className="p-3.5 rounded-xl bg-[#0B0D18] border border-[#8B5CF6]/40 text-center space-y-1.5">
                    <div className="w-8 h-8 mx-auto rounded-lg bg-[#8B5CF6]/20 flex items-center justify-center text-[#A78BFA]">
                      <Layers className="w-4 h-4" />
                    </div>
                    <p className="text-xs font-semibold text-white">WEday App</p>
                    <p className="text-[11px] font-mono text-[#94A3B8]">Next.js 16 + TS</p>
                  </div>

                  {/* Center Orchestrator */}
                  <div className="space-y-3">
                    <div className="p-3 rounded-xl bg-[#171B2C] border border-[#22D3EE]/40 flex items-center gap-2.5">
                      <Terminal className="w-4 h-4 text-[#22D3EE] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">NestJS API</p>
                        <p className="text-[10px] font-mono text-[#94A3B8]">BandMemberGuard</p>
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-[#171B2C] border border-[#22C55E]/35 flex items-center gap-2.5">
                      <Database className="w-4 h-4 text-[#22C55E] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">PostgreSQL</p>
                        <p className="text-[10px] font-mono text-[#94A3B8]">Prisma + Redis</p>
                      </div>
                    </div>
                  </div>

                  {/* Right AI & GitHub Nodes */}
                  <div className="space-y-2.5">
                    {[
                      { label: '8 AI Agents', sub: 'Orchestrator', color: 'border-[#8B5CF6]/40 text-[#A78BFA]' },
                      { label: 'GitHub Engine', sub: 'Octokit + Actions', color: 'border-[#3B82F6]/40 text-[#60A5FA]' },
                      { label: 'Realtime Mesh', sub: 'Socket.IO Sync', color: 'border-[#22D3EE]/40 text-[#22D3EE]' },
                    ].map((node) => (
                      <div
                        key={node.label}
                        className={`px-3 py-2 rounded-lg bg-[#0B0D18] border ${node.color}`}
                      >
                        <p className="text-xs font-medium text-white">{node.label}</p>
                        <p className="text-[10px] font-mono text-[#94A3B8]">{node.sub}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Live Traceability Mini-Ledger inside Preview */}
                <div className="mt-5 pt-4 border-t border-[rgba(255,255,255,0.08)] space-y-2">
                  {PREVIEW_TRACES.map((row) => (
                    <div
                      key={row.req}
                      className="px-3 py-2 rounded-lg bg-[#0B0D18] border border-[rgba(255,255,255,0.06)] flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-[#A78BFA] font-semibold shrink-0">
                          {row.req}
                        </span>
                        <span className="text-[#F8FAFC] truncate">{row.title}</span>
                      </div>
                      <span
                        className={`shrink-0 font-mono text-[11px] px-2 py-0.5 rounded-full ${
                          row.status === 'verified'
                            ? 'bg-[#22C55E]/15 text-[#22C55E]'
                            : 'bg-[#F59E0B]/15 text-[#F59E0B]'
                        }`}
                      >
                        {row.ci}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Core Workspace Capabilities Grid */}
          <section
            id="features"
            className={`mt-20 pt-12 border-t grid grid-cols-1 md:grid-cols-3 gap-6 ${
              isDark ? 'border-[rgba(255,255,255,0.08)]' : 'border-[rgba(17,24,39,0.08)]'
            }`}
          >
            {[
              {
                icon: Network,
                accent: 'text-[#A78BFA] bg-[#8B5CF6]/12 border-[#8B5CF6]/25',
                title: 'End-to-End Traceability',
                desc: 'Link PRD requirements to Architecture nodes, Kanban tasks, Git commits, Pull Requests, and verified TestRuns.',
              },
              {
                icon: GitBranch,
                accent: 'text-[#22D3EE] bg-[#22D3EE]/12 border-[#22D3EE]/25',
                title: 'Selective GitHub Sync',
                desc: 'Connect authorized repositories with AES-256-GCM encrypted credentials, HMAC webhooks, and branch/PR inspection.',
              },
              {
                icon: ShieldCheck,
                accent: 'text-[#22C55E] bg-[#22C55E]/12 border-[#22C55E]/25',
                title: 'Human-Gated Intelligence',
                desc: '8 specialized agents propose tasks, risk findings, and scheduled weekly sprint plans requiring explicit team approval.',
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className={`p-6 rounded-2xl border space-y-3 ${
                    isDark
                      ? 'bg-[#10121E] border-[rgba(139,92,246,0.14)]'
                      : 'bg-white border-[rgba(17,24,39,0.08)]'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center ${feat.accent}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-semibold">{feat.title}</h3>
                  <p className={`text-sm leading-relaxed ${isDark ? 'text-[#94A3B8]' : 'text-[#4B5565]'}`}>
                    {feat.desc}
                  </p>
                </div>
              );
            })}
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer
        className={`w-full border-t py-6 px-6 md:px-10 text-xs ${
          isDark
            ? 'border-[rgba(255,255,255,0.08)] text-[#64748B]'
            : 'border-[rgba(17,24,39,0.08)] text-[#6B7487]'
        }`}
      >
        <div className="max-w-[1320px] mx-auto flex flex-wrap items-center justify-between gap-4">
          <span className="font-mono">
            &copy; {new Date().getFullYear()} WEday — Collaborative Software Development Workspace
          </span>
          <div className="flex items-center gap-5">
            <button
              onClick={toggleTheme}
              className={`flex items-center gap-1.5 transition-colors ${
                isDark ? 'hover:text-white' : 'hover:text-[#111827]'
              }`}
            >
              {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{isDark ? 'Light theme' : 'Obsidian dark'}</span>
            </button>
            <Link
              href="/workspace"
              className={`transition-colors ${
                isDark ? 'text-[#94A3B8] hover:text-white' : 'text-[#4B5565] hover:text-[#111827]'
              }`}
            >
              Workspace
            </Link>
          </div>
        </div>
      </footer>

      {/* Philosophy / About Modal */}
      {isAboutOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className={`w-full max-w-lg p-6 rounded-2xl border shadow-2xl relative space-y-5 max-h-[calc(100vh-2rem)] overflow-y-auto ${
              isDark
                ? 'bg-[#10121E] border-[rgba(139,92,246,0.25)] text-[#F8FAFC]'
                : 'bg-white border-[rgba(17,24,39,0.1)] text-[#111827]'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-[#8B5CF6] flex items-center justify-center text-white font-bold text-xs">
                  W
                </span>
                <span className="font-semibold text-lg">WEday Architecture</span>
              </div>
              <button
                onClick={() => setIsAboutOpen(false)}
                className="p-1.5 rounded-lg text-[#94A3B8] hover:text-white"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className={`text-sm leading-relaxed ${isDark ? 'text-[#94A3B8]' : 'text-[#4B5565]'}`}>
              WEday links Requirements, Architecture Diagrams, Task Boards, GitHub Code, CI Testing, Risks, and Reports inside one Band-isolated platform.
            </p>
            <div className="p-3 rounded-xl bg-[#080912] border border-[rgba(139,92,246,0.2)] font-mono text-xs text-center text-[#A78BFA]">
              PRD -&gt; Architecture -&gt; Tasks -&gt; Code -&gt; Commits -&gt; Tests -&gt; Reports
            </div>
          </div>
        </div>
      )}

      {/* Local Dev Login Modal */}
      {isDevLoginOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className={`w-full max-w-sm p-6 rounded-2xl border shadow-2xl space-y-4 ${
              isDark
                ? 'bg-[#10121E] border-[rgba(139,92,246,0.25)] text-[#F8FAFC]'
                : 'bg-white border-[rgba(17,24,39,0.1)] text-[#111827]'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">Local developer session</h3>
              <button onClick={() => setIsDevLoginOpen(false)} className="p-1 text-[#94A3B8] hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleDevLogin} className="space-y-3">
              <input
                type="text"
                value={devUsername}
                onChange={(e) => setDevUsername(e.target.value)}
                className="w-full bg-[#080912] border border-[rgba(139,92,246,0.2)] rounded-xl px-3.5 py-2.5 text-xs font-mono text-white outline-none focus:border-[#8B5CF6]"
                required
              />
              <button
                type="submit"
                disabled={loggingIn}
                className="w-full h-10 rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#6D28D9] text-white text-xs font-semibold"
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
            className={`w-full max-w-md p-6 rounded-2xl border shadow-2xl space-y-4 max-h-[calc(100vh-2rem)] overflow-y-auto ${
              isDark
                ? 'bg-[#10121E] border-[rgba(139,92,246,0.25)] text-[#F8FAFC]'
                : 'bg-white border-[rgba(17,24,39,0.1)] text-[#111827]'
            }`}
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-semibold">GitHub account authorization</h3>
                <p className="text-xs text-[#94A3B8] mt-1">
                  Sign in with your GitHub username and optional personal access token.
                </p>
              </div>
              <button onClick={() => setIsGithubLoginOpen(false)} className="p-1 text-[#94A3B8] hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {['BhuvanaBhupathi', 'weday-admin'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setGithubUsername(preset)}
                  className={`h-8 px-3 rounded-lg text-xs font-mono border ${
                    githubUsername === preset
                      ? 'bg-[#8B5CF6]/20 border-[#8B5CF6] text-white'
                      : 'bg-[#080912] border-[rgba(255,255,255,0.1)] text-[#94A3B8]'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            <form onSubmit={handleGithubDirectLogin} className="space-y-3">
              <div>
                <label className="block text-xs text-[#94A3B8] mb-1">GitHub username</label>
                <input
                  type="text"
                  value={githubUsername}
                  onChange={(e) => setGithubUsername(e.target.value)}
                  required
                  className="w-full bg-[#080912] border border-[rgba(139,92,246,0.2)] rounded-xl px-3.5 py-2 text-xs font-mono text-white outline-none focus:border-[#8B5CF6]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#94A3B8] mb-1">Personal access token (optional)</label>
                <input
                  type="password"
                  value={githubToken}
                  onChange={(e) => setGithubToken(e.target.value)}
                  placeholder="Encrypted with AES-256-GCM at rest"
                  className="w-full bg-[#080912] border border-[rgba(139,92,246,0.2)] rounded-xl px-3.5 py-2 text-xs font-mono text-white outline-none focus:border-[#8B5CF6]"
                />
              </div>
              {githubError && (
                <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-mono">
                  {githubError}
                </div>
              )}
              <button
                type="submit"
                disabled={githubAuthLoading}
                className="w-full h-10 rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#6D28D9] text-white text-xs font-semibold flex items-center justify-center gap-2"
              >
                <span>{githubAuthLoading ? 'Authorizing...' : 'Continue to workspace'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Google Authentication Modal */}
      {isGoogleLoginOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className={`w-full max-w-md p-6 rounded-2xl border shadow-2xl space-y-4 ${
              isDark
                ? 'bg-[#10121E] border-[rgba(139,92,246,0.25)] text-[#F8FAFC]'
                : 'bg-white border-[rgba(17,24,39,0.1)] text-[#111827]'
            }`}
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-semibold">Google sign in</h3>
                <p className="text-xs text-[#94A3B8] mt-1">
                  Authenticate via Google OAuth 2.0 or open a local Google workspace session.
                </p>
              </div>
              <button onClick={() => setIsGoogleLoginOpen(false)} className="p-1 text-[#94A3B8] hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleGoogleOAuthRedirect}
              className="w-full h-10 rounded-full bg-white text-[#080912] text-xs font-semibold hover:bg-slate-100 transition-colors"
            >
              Continue with Google OAuth 2.0
            </button>

            <div className="text-center text-xs text-[#64748B]">Or local email session</div>

            <form onSubmit={handleGoogleLocalLogin} className="space-y-3">
              <input
                type="email"
                value={googleEmail}
                onChange={(e) => setGoogleEmail(e.target.value)}
                placeholder="developer@gmail.com"
                required
                className="w-full bg-[#080912] border border-[rgba(139,92,246,0.2)] rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-[#8B5CF6]"
              />
              <input
                type="text"
                value={googleName}
                onChange={(e) => setGoogleName(e.target.value)}
                placeholder="Full name (optional)"
                className="w-full bg-[#080912] border border-[rgba(139,92,246,0.2)] rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-[#8B5CF6]"
              />
              <button
                type="submit"
                disabled={googleAuthLoading}
                className="w-full h-10 rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#6D28D9] text-white text-xs font-semibold"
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
