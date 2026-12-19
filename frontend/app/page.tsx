'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  GitBranch,
  Layers,
  Lock,
  Moon,
  Network,
  Play,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import { WedaySparkLogo, HeroDeveloperIllustration } from '../components/ui/weday-illustrations';

export default function LandingPage() {
  const [theme, setTheme] = useState<'dark' | 'light'>('light');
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
    const activeTheme = saved === 'dark' ? 'dark' : 'light';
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
        isDark ? 'bg-[#080912] text-[#F8FAFC]' : 'bg-[#F5F6FA] text-[#111827]'
      }`}
    >
      {/* Top Navbar */}
      <header
        className={`relative z-30 w-full border-b ${
          isDark
            ? 'border-[rgba(139,92,246,0.14)] bg-[#080912]/90 backdrop-blur-md'
            : 'border-[rgba(15,23,42,0.07)] bg-white/90 backdrop-blur-md'
        }`}
      >
        <div className="max-w-[1320px] mx-auto px-6 md:px-10 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 focus:outline-none">
            <WedaySparkLogo className="w-8 h-8" />
            <span className="font-semibold text-base tracking-tight">WEday</span>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm">
            <a
              href="#features"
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
              title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className={`h-9 w-9 rounded-full border flex items-center justify-center transition-colors ${
                isDark
                  ? 'border-[rgba(255,255,255,0.12)] bg-[#10121E] text-[#94A3B8] hover:text-white'
                  : 'border-[rgba(15,23,42,0.1)] bg-white text-[#4B5565] hover:text-[#111827]'
              }`}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {user ? (
              <Link
                href="/workspace"
                className="h-9 px-5 rounded-full bg-gradient-to-r from-[#7C6FF6] to-[#5B4BDF] hover:from-[#6C5CE7] hover:to-[#4C3DC9] text-white text-xs font-semibold flex items-center gap-2 shadow-sm shadow-[#6C5CE7]/25 transition-all"
              >
                <span>Workspace ({user.username})</span>
              </Link>
            ) : (
              <button
                onClick={() => setIsGithubLoginOpen(true)}
                className="h-9 px-5 rounded-full bg-gradient-to-r from-[#7C6FF6] to-[#5B4BDF] hover:from-[#6C5CE7] hover:to-[#4C3DC9] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm shadow-[#6C5CE7]/25 transition-all"
              >
                <span>Get Started</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Hero */}
      <main className="relative flex-1 overflow-hidden">
        <div className="max-w-[1320px] mx-auto px-6 md:px-10 pt-10 md:pt-16 pb-16">
          <div
            className={`rounded-[32px] border p-8 md:p-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center ${
              isDark
                ? 'bg-[#10121E] border-[rgba(139,92,246,0.2)]'
                : 'bg-white border-[rgba(15,23,42,0.07)] shadow-[0_12px_40px_rgba(15,23,42,0.05)]'
            }`}
          >
            {/* Left Copy */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EEF2FF] border border-[#C7D2FE] text-[#5B4BDF] text-xs font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-[#6C5CE7]" />
                <span>WEday · AI-Powered Software Workspace</span>
              </div>

              <h1 className="text-4xl sm:text-5xl md:text-[54px] font-semibold tracking-[-0.03em] leading-[1.1]">
                <span className={isDark ? 'text-[#CBD5E1]' : 'text-[#374151]'}>Build. Collaborate.</span>
                <br />
                <span className={isDark ? 'text-white' : 'text-[#111827]'}>Ship </span>
                <span className={`relative inline-block italic font-medium ${isDark ? 'text-white' : 'text-[#1E293B]'}`}>
                  Smarter.
                  <svg
                    viewBox="0 0 210 16"
                    fill="none"
                    className="w-full h-3.5 -mt-1 block"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M3 11C52 3 140 2 206 10"
                      stroke="#8B7EFF"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </h1>

              <p
                className={`text-base sm:text-lg leading-relaxed max-w-lg ${
                  isDark ? 'text-[#94A3B8]' : 'text-[#4B5565]'
                }`}
              >
                An AI-powered workspace for modern software teams — plan, build, test and ship with confidence.
              </p>

              <div className="pt-1 flex flex-wrap items-center gap-3.5">
                {user ? (
                  <Link
                    href="/workspace"
                    className="h-11 px-6 rounded-full bg-gradient-to-r from-[#7C6FF6] to-[#5B4BDF] hover:from-[#6C5CE7] hover:to-[#4C3DC9] text-white text-sm font-semibold flex items-center gap-2 shadow-md shadow-[#6C5CE7]/25 transition-all"
                  >
                    <span>Open Workspace</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                ) : (
                  <button
                    onClick={() => setIsGithubLoginOpen(true)}
                    className="h-11 px-6 rounded-full bg-gradient-to-r from-[#7C6FF6] to-[#5B4BDF] hover:from-[#6C5CE7] hover:to-[#4C3DC9] text-white text-sm font-semibold flex items-center gap-2 shadow-md shadow-[#6C5CE7]/25 transition-all"
                  >
                    <span>Start for Free</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}

                <Link
                  href="/workspace"
                  className={`h-11 px-6 rounded-full text-sm font-medium border flex items-center gap-2 transition-colors ${
                    isDark
                      ? 'bg-[#080912] hover:bg-[#171B2C] border-[rgba(255,255,255,0.12)] text-white'
                      : 'bg-white hover:bg-[#F5F6FA] border-[rgba(15,23,42,0.14)] text-[#111827]'
                  }`}
                >
                  <Play className="w-3.5 h-3.5 text-[#5B4BDF]" />
                  <span>Watch Demo</span>
                </Link>
              </div>

              {/* Access Links */}
              <div
                className={`flex flex-wrap items-center gap-4 text-xs ${
                  isDark ? 'text-[#94A3B8]' : 'text-[#6B7280]'
                }`}
              >
                <span>Direct access:</span>
                <button
                  onClick={() => setIsGithubLoginOpen(true)}
                  className="underline underline-offset-4 hover:text-[#5B4BDF] transition-colors"
                >
                  GitHub account
                </button>
                <button
                  onClick={() => setIsGoogleLoginOpen(true)}
                  className="underline underline-offset-4 hover:text-[#5B4BDF] transition-colors"
                >
                  Google OAuth
                </button>
                <button
                  onClick={() => setIsDevLoginOpen(true)}
                  className="font-mono underline underline-offset-4 hover:text-[#5B4BDF] transition-colors"
                >
                  Local dev session
                </button>
              </div>

              {/* Real Capability Verification Strip (zero fabricated user counts) */}
              <div
                className={`pt-5 border-t flex flex-wrap items-center gap-6 text-xs ${
                  isDark ? 'border-[rgba(255,255,255,0.08)]' : 'border-[rgba(15,23,42,0.07)]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-[#5B4BDF]" />
                  <span className="font-medium">8 AI Agents</span>
                </div>
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#5B4BDF]" />
                  <span className="font-medium">AES-256-GCM Encrypted</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2
                    className={`w-4 h-4 ${backendHealthy === false ? 'text-amber-500' : 'text-[#16A34A]'}`}
                  />
                  <span className="font-medium">
                    {backendHealthy === null
                      ? 'Checking API...'
                      : backendHealthy
                      ? 'Backend API Online'
                      : 'API Offline'}
                  </span>
                </div>
              </div>
            </div>

            {/* Right Illustration */}
            <div className="lg:col-span-6">
              <HeroDeveloperIllustration />
            </div>
          </div>

          {/* 3-Column Feature Row */}
          <section id="features" className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                icon: Network,
                tint: 'bg-[#EEF2FF] text-[#5B4BDF]',
                title: 'Requirement Traceability',
                desc: 'Link PRD specs to Architecture nodes, Kanban tasks, Git commits, Pull Requests, and verified CI TestRuns.',
              },
              {
                icon: GitBranch,
                tint: 'bg-[#ECFDF5] text-[#16A34A]',
                title: 'Direct GitHub Engine',
                desc: 'Connect selected public or private repositories cleanly with encrypted tokens, branch inspection, and PR diffs.',
              },
              {
                icon: ShieldCheck,
                tint: 'bg-[#FFFBEB] text-[#D97706]',
                title: 'Human-Gated AI Agents',
                desc: '8 specialized intelligence agents analyze code, assess risks, and draft sprint plans awaiting your approval.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className={`p-6 rounded-2xl border space-y-3 ${
                    isDark
                      ? 'bg-[#10121E] border-[rgba(139,92,246,0.16)]'
                      : 'bg-white border-[rgba(15,23,42,0.07)] shadow-[0_4px_20px_rgba(15,23,42,0.03)]'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${item.tint}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-semibold">{item.title}</h3>
                  <p className={`text-sm leading-relaxed ${isDark ? 'text-[#94A3B8]' : 'text-[#4B5565]'}`}>
                    {item.desc}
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
            : 'border-[rgba(15,23,42,0.07)] text-[#6B7280]'
        }`}
      >
        <div className="max-w-[1320px] mx-auto flex flex-wrap items-center justify-between gap-4">
          <span className="font-mono">
            &copy; {new Date().getFullYear()} WEday — Collaborative Software Development Workspace
          </span>
          <div className="flex items-center gap-5">
            <button onClick={toggleTheme} className="flex items-center gap-1.5 hover:text-[#5B4BDF] transition-colors">
              {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{isDark ? 'Light cloud' : 'Dark slate'}</span>
            </button>
            <Link href="/workspace" className="hover:text-[#5B4BDF] transition-colors">
              Workspace
            </Link>
          </div>
        </div>
      </footer>

      {/* Architecture Modal */}
      {isAboutOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className={`w-full max-w-lg p-6 rounded-2xl border shadow-2xl space-y-5 max-h-[calc(100vh-2rem)] overflow-y-auto ${
              isDark
                ? 'bg-[#10121E] border-[rgba(139,92,246,0.25)] text-white'
                : 'bg-white border-[rgba(15,23,42,0.1)] text-[#111827]'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <WedaySparkLogo className="w-7 h-7" />
                <span className="font-semibold text-lg">WEday Architecture</span>
              </div>
              <button onClick={() => setIsAboutOpen(false)} className="p-1 text-[#6B7280] hover:text-[#111827]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className={`text-sm leading-relaxed ${isDark ? 'text-[#94A3B8]' : 'text-[#4B5565]'}`}>
              WEday links Requirements, Architecture Diagrams, Task Boards, GitHub Code, CI Testing, Risks, and Reports inside one Band-isolated platform.
            </p>
            <div className="p-3 rounded-xl bg-[#EEF2FF] border border-[#C7D2FE] font-mono text-xs text-center text-[#5B4BDF]">
              PRD -&gt; Architecture -&gt; Tasks -&gt; Code -&gt; Commits -&gt; Tests -&gt; Reports
            </div>
          </div>
        </div>
      )}

      {/* Local Dev Login Modal */}
      {isDevLoginOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className={`w-full max-w-sm p-6 rounded-2xl border shadow-2xl space-y-4 ${
              isDark
                ? 'bg-[#10121E] border-[rgba(139,92,246,0.25)] text-white'
                : 'bg-white border-[rgba(15,23,42,0.1)] text-[#111827]'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">Local developer session</h3>
              <button onClick={() => setIsDevLoginOpen(false)} className="p-1 text-[#6B7280]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleDevLogin} className="space-y-3">
              <input
                type="text"
                value={devUsername}
                onChange={(e) => setDevUsername(e.target.value)}
                className={`w-full border rounded-xl px-3.5 py-2.5 text-xs font-mono outline-none focus:border-[#6C5CE7] ${
                  isDark ? 'bg-[#080912] border-[rgba(255,255,255,0.14)] text-white' : 'bg-[#F5F6FA] border-[rgba(15,23,42,0.12)] text-[#111827]'
                }`}
                required
              />
              <button
                type="submit"
                disabled={loggingIn}
                className="w-full h-10 rounded-full bg-gradient-to-r from-[#7C6FF6] to-[#5B4BDF] text-white text-xs font-semibold"
              >
                {loggingIn ? 'Authenticating...' : 'Enter workspace'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* GitHub Direct Authorization Modal */}
      {isGithubLoginOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className={`w-full max-w-md p-6 rounded-2xl border shadow-2xl space-y-4 max-h-[calc(100vh-2rem)] overflow-y-auto ${
              isDark
                ? 'bg-[#10121E] border-[rgba(139,92,246,0.25)] text-white'
                : 'bg-white border-[rgba(15,23,42,0.1)] text-[#111827]'
            }`}
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-semibold">GitHub account authorization</h3>
                <p className={`text-xs mt-1 ${isDark ? 'text-[#94A3B8]' : 'text-[#4B5565]'}`}>
                  Sign in with your GitHub username and optional personal access token.
                </p>
              </div>
              <button onClick={() => setIsGithubLoginOpen(false)} className="p-1 text-[#6B7280]">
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
                      ? 'bg-[#EEF2FF] border-[#6C5CE7] text-[#5B4BDF] font-semibold'
                      : isDark
                      ? 'bg-[#080912] border-[rgba(255,255,255,0.1)] text-[#94A3B8]'
                      : 'bg-[#F5F6FA] border-[rgba(15,23,42,0.1)] text-[#4B5565]'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            <form onSubmit={handleGithubDirectLogin} className="space-y-3">
              <div>
                <label className="block text-xs text-[#6B7280] mb-1">GitHub username</label>
                <input
                  type="text"
                  value={githubUsername}
                  onChange={(e) => setGithubUsername(e.target.value)}
                  required
                  className={`w-full border rounded-xl px-3.5 py-2 text-xs font-mono outline-none focus:border-[#6C5CE7] ${
                    isDark ? 'bg-[#080912] border-[rgba(255,255,255,0.14)] text-white' : 'bg-[#F5F6FA] border-[rgba(15,23,42,0.12)] text-[#111827]'
                  }`}
                />
              </div>
              <div>
                <label className="block text-xs text-[#6B7280] mb-1">Personal access token (optional)</label>
                <input
                  type="password"
                  value={githubToken}
                  onChange={(e) => setGithubToken(e.target.value)}
                  placeholder="Encrypted with AES-256-GCM at rest"
                  className={`w-full border rounded-xl px-3.5 py-2 text-xs font-mono outline-none focus:border-[#6C5CE7] ${
                    isDark ? 'bg-[#080912] border-[rgba(255,255,255,0.14)] text-white' : 'bg-[#F5F6FA] border-[rgba(15,23,42,0.12)] text-[#111827]'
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
                className="w-full h-10 rounded-full bg-gradient-to-r from-[#7C6FF6] to-[#5B4BDF] text-white text-xs font-semibold flex items-center justify-center gap-2"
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
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className={`w-full max-w-md p-6 rounded-2xl border shadow-2xl space-y-4 ${
              isDark
                ? 'bg-[#10121E] border-[rgba(139,92,246,0.25)] text-white'
                : 'bg-white border-[rgba(15,23,42,0.1)] text-[#111827]'
            }`}
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-semibold">Google sign in</h3>
                <p className={`text-xs mt-1 ${isDark ? 'text-[#94A3B8]' : 'text-[#4B5565]'}`}>
                  Authenticate via Google OAuth 2.0 or open a local Google workspace session.
                </p>
              </div>
              <button onClick={() => setIsGoogleLoginOpen(false)} className="p-1 text-[#6B7280]">
                <X className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleGoogleOAuthRedirect}
              className={`w-full h-10 rounded-full border text-xs font-semibold transition-colors ${
                isDark
                  ? 'bg-white text-[#111827] border-transparent'
                  : 'bg-[#111827] text-white border-transparent hover:bg-[#1F2937]'
              }`}
            >
              Continue with Google OAuth 2.0
            </button>

            <div className="text-center text-xs text-[#6B7280]">Or local email session</div>

            <form onSubmit={handleGoogleLocalLogin} className="space-y-3">
              <input
                type="email"
                value={googleEmail}
                onChange={(e) => setGoogleEmail(e.target.value)}
                placeholder="developer@gmail.com"
                required
                className={`w-full border rounded-xl px-3.5 py-2 text-xs outline-none focus:border-[#6C5CE7] ${
                  isDark ? 'bg-[#080912] border-[rgba(255,255,255,0.14)] text-white' : 'bg-[#F5F6FA] border-[rgba(15,23,42,0.12)] text-[#111827]'
                }`}
              />
              <input
                type="text"
                value={googleName}
                onChange={(e) => setGoogleName(e.target.value)}
                placeholder="Full name (optional)"
                className={`w-full border rounded-xl px-3.5 py-2 text-xs outline-none focus:border-[#6C5CE7] ${
                  isDark ? 'bg-[#080912] border-[rgba(255,255,255,0.14)] text-white' : 'bg-[#F5F6FA] border-[rgba(15,23,42,0.12)] text-[#111827]'
                }`}
              />
              <button
                type="submit"
                disabled={googleAuthLoading}
                className="w-full h-10 rounded-full bg-gradient-to-r from-[#7C6FF6] to-[#5B4BDF] text-white text-xs font-semibold"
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
