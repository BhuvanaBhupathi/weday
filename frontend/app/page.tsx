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
  Mail,
  Moon,
  Network,
  Play,
  ShieldCheck,
  Sun,
  Terminal,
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

  // Google & Email Authentication State
  const [isGoogleLoginOpen, setIsGoogleLoginOpen] = useState(false);
  const [isEmailLoginOpen, setIsEmailLoginOpen] = useState(false);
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
              href="#workflow"
              className={`transition-colors ${
                isDark ? 'text-[#94A3B8] hover:text-white' : 'text-[#737487] hover:text-[#191927]'
              }`}
            >
              Product
            </a>
            <a
              href="#features"
              className={`transition-colors ${
                isDark ? 'text-[#94A3B8] hover:text-white' : 'text-[#737487] hover:text-[#191927]'
              }`}
            >
              Features
            </a>
            <a
              href="#agents"
              className={`transition-colors ${
                isDark ? 'text-[#94A3B8] hover:text-white' : 'text-[#737487] hover:text-[#191927]'
              }`}
            >
              Pricing
            </a>
            <button
              onClick={() => setIsAboutOpen(true)}
              className={`transition-colors ${
                isDark ? 'text-[#94A3B8] hover:text-white' : 'text-[#737487] hover:text-[#191927]'
              }`}
            >
              Docs
            </button>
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

              {/* Sign-in Provider Buttons (GitHub, Google, Email) */}
              <div className="space-y-2">
                <p
                  className={`text-[11px] font-medium uppercase tracking-wider ${
                    isDark ? 'text-[#94A3B8]' : 'text-[#737487]'
                  }`}
                >
                  Quick Sign In
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsGithubLoginOpen(true)}
                    className={`h-10 px-4 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-all shadow-xs ${
                      isDark
                        ? 'bg-[#171B2C] hover:bg-[#1E2438] border-[rgba(255,255,255,0.12)] text-white'
                        : 'bg-white hover:bg-[#F5F6FA] border-[#E8E8F0] hover:border-[#6C5CE7]/40 text-[#191927]'
                    }`}
                  >
                    <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fillRule="evenodd"
                        clipRule="evenodd"
                        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                      />
                    </svg>
                    <span>GitHub</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsGoogleLoginOpen(true)}
                    className={`h-10 px-4 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-all shadow-xs ${
                      isDark
                        ? 'bg-[#171B2C] hover:bg-[#1E2438] border-[rgba(255,255,255,0.12)] text-white'
                        : 'bg-white hover:bg-[#F5F6FA] border-[#E8E8F0] hover:border-[#6C5CE7]/40 text-[#191927]'
                    }`}
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.25 0-6-2.19-6.98-5.14H1.01v3.14C3.05 21.2 7.21 24 12 24z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.02 14.03c-.25-.74-.39-1.54-.39-2.36 0-.82.14-1.62.39-2.36V6.17H1.01C.37 7.45 0 8.88 0 10.37c0 1.49.37 2.92 1.01 4.2l4.01-3.14z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.79 0 3.41.62 4.68 1.83l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.8 1.01 6.83l4.01 3.14C6 6.94 8.75 4.75 12 4.75z"
                      />
                    </svg>
                    <span>Google</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsEmailLoginOpen(true)}
                    className={`h-10 px-4 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-all shadow-xs ${
                      isDark
                        ? 'bg-[#171B2C] hover:bg-[#1E2438] border-[rgba(255,255,255,0.12)] text-white'
                        : 'bg-white hover:bg-[#F5F6FA] border-[#E8E8F0] hover:border-[#6C5CE7]/40 text-[#191927]'
                    }`}
                  >
                    <Mail className="w-4 h-4 text-[#6C5CE7] shrink-0" />
                    <span>Email</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsDevLoginOpen(true)}
                    className={`h-10 px-3 rounded-xl border text-xs font-mono flex items-center gap-1.5 transition-colors ${
                      isDark
                        ? 'bg-transparent border-[rgba(255,255,255,0.1)] text-[#94A3B8] hover:text-white'
                        : 'bg-transparent border-[#E8E8F0] text-[#737487] hover:text-[#191927] hover:bg-[#F5F6FA]'
                    }`}
                    title="Quick local dev session"
                  >
                    <Terminal className="w-3.5 h-3.5" />
                    <span>Dev</span>
                  </button>
                </div>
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
                tint: 'bg-[#EEEAFE] text-[#6C5CE7]',
                title: 'Requirement Traceability',
                desc: 'Link PRD specs to Architecture nodes, Kanban tasks, Git commits, Pull Requests, and verified CI TestRuns.',
              },
              {
                icon: GitBranch,
                tint: 'bg-[#ECFDF5] text-[#2DBD85]',
                title: 'Direct GitHub Engine',
                desc: 'Connect selected public or private repositories cleanly with AES-256-GCM encrypted tokens, branch inspection, and PR diffs.',
              },
              {
                icon: ShieldCheck,
                tint: 'bg-[#FEF3C7] text-[#F3A63B]',
                title: 'Human-Gated AI Agents',
                desc: '8 specialized intelligence agents analyze code, assess risks, and draft sprint plans awaiting explicit team approval.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className={`p-6 rounded-2xl border space-y-3 ${
                    isDark
                      ? 'bg-[#10121E] border-[rgba(139,92,246,0.16)]'
                      : 'bg-white border-[#E8E8F0] shadow-[0_4px_20px_rgba(25,25,39,0.03)]'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${item.tint}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-semibold">{item.title}</h3>
                  <p className={`text-sm leading-relaxed ${isDark ? 'text-[#94A3B8]' : 'text-[#737487]'}`}>
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </section>

          {/* How WEday Works Workflow Strip */}
          <section
            id="workflow"
            className={`mt-10 p-8 rounded-[24px] border space-y-6 ${
              isDark ? 'bg-[#10121E] border-[rgba(139,92,246,0.18)]' : 'bg-white border-[#E8E8F0]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6C5CE7]">How WEday Works</p>
                <h2 className="text-2xl font-bold mt-1">End-to-End Engineering Traceability</h2>
              </div>
              <Link
                href="/workspace"
                className="text-xs font-semibold text-[#6C5CE7] hover:underline flex items-center gap-1"
              >
                <span>Explore Live Workspace</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 text-xs">
              {[
                { step: '01', name: 'PRD Specs', desc: 'Living versioned docs' },
                { step: '02', name: 'Architecture', desc: 'Interactive node graph' },
                { step: '03', name: 'Task Board', desc: 'Human-gated Kanban' },
                { step: '04', name: 'Code Viewer', desc: 'Monaco + SHA-256 notes' },
                { step: '05', name: 'Git Sync', desc: 'Commits & PR diffs' },
                { step: '06', name: 'CI Testing', desc: 'GitHub Actions runs' },
                { step: '07', name: 'Reports', desc: 'Scheduled CSV & PDF' },
              ].map((s) => (
                <div
                  key={s.step}
                  className={`p-3.5 rounded-[14px] border space-y-1 ${
                    isDark ? 'bg-[#080912] border-[rgba(255,255,255,0.08)]' : 'bg-[#F5F6FA] border-[#E8E8F0]'
                  }`}
                >
                  <span className="text-[10px] font-mono font-bold text-[#6C5CE7]">{s.step}</span>
                  <p className="font-semibold">{s.name}</p>
                  <p className={`text-[11px] ${isDark ? 'text-[#94A3B8]' : 'text-[#737487]'}`}>{s.desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* 8 Specialized AI Agents & Open Plan CTA */}
          <section id="agents" className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div
              className={`lg:col-span-8 p-7 rounded-[24px] border space-y-4 ${
                isDark ? 'bg-[#10121E] border-[rgba(139,92,246,0.18)]' : 'bg-white border-[#E8E8F0]'
              }`}
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6C5CE7]">AI Agent Center</p>
                <h2 className="text-xl font-bold mt-1">8 Coordinated Engineering Agents</h2>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                {[
                  'Project Analyst',
                  'Code Intelligence',
                  'Task Planner',
                  'Task Coordinator',
                  'Testing Analyst',
                  'Risk Assessment',
                  'Reporting Agent',
                  'Weekly Planner',
                ].map((name) => (
                  <div
                    key={name}
                    className={`p-3 rounded-[12px] border font-medium ${
                      isDark ? 'bg-[#080912] border-[rgba(255,255,255,0.08)]' : 'bg-[#F4F1FF] border-[#EEEAFE] text-[#191927]'
                    }`}
                  >
                    {name}
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-4 p-7 rounded-[24px] bg-[#6C5CE7] text-white flex flex-col justify-between gap-5">
              <div className="space-y-2">
                <p className="text-xs font-mono uppercase tracking-wider text-[#EEEAFE]">Open Source Workspace</p>
                <h3 className="text-2xl font-bold">Free for Your Engineering Team</h3>
                <p className="text-xs text-[#EEEAFE] leading-relaxed">
                  Self-host with PostgreSQL + Redis or start locally in seconds with Google OAuth &amp; GitHub login.
                </p>
              </div>
              <button
                onClick={() => (user ? (window.location.href = '/workspace') : setIsGithubLoginOpen(true))}
                className="h-10 px-5 rounded-full bg-white text-[#6C5CE7] text-xs font-bold flex items-center justify-center gap-2 hover:bg-[#F4F1FF] transition-colors"
              >
                <span>{user ? 'Open Workspace' : 'Start for Free'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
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
              className={`w-full h-10 rounded-full border text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
                isDark
                  ? 'bg-white text-[#111827] border-transparent'
                  : 'bg-[#111827] text-white border-transparent hover:bg-[#1F2937]'
              }`}
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
                <path fill="#34A853" d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.25 0-6-2.19-6.98-5.14H1.01v3.14C3.05 21.2 7.21 24 12 24z" />
                <path fill="#FBBC05" d="M5.02 14.03c-.25-.74-.39-1.54-.39-2.36 0-.82.14-1.62.39-2.36V6.17H1.01C.37 7.45 0 8.88 0 10.37c0 1.49.37 2.92 1.01 4.2l4.01-3.14z" />
                <path fill="#EA4335" d="M12 4.75c1.79 0 3.41.62 4.68 1.83l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.8 1.01 6.83l4.01 3.14C6 6.94 8.75 4.75 12 4.75z" />
              </svg>
              <span>Continue with Google OAuth 2.0</span>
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

      {/* Email Sign In Modal */}
      {isEmailLoginOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className={`w-full max-w-md p-6 rounded-2xl border shadow-2xl space-y-4 ${
              isDark
                ? 'bg-[#10121E] border-[rgba(139,92,246,0.25)] text-white'
                : 'bg-white border-[rgba(15,23,42,0.1)] text-[#111827]'
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#EEEAFE] border border-[#8B7CF6]/30 flex items-center justify-center text-[#6C5CE7]">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-semibold">Sign in with Email</h3>
                  <p className={`text-xs mt-0.5 ${isDark ? 'text-[#94A3B8]' : 'text-[#4B5565]'}`}>
                    Access your WEday workspace with your work or team email.
                  </p>
                </div>
              </div>
              <button onClick={() => setIsEmailLoginOpen(false)} className="p-1 text-[#6B7280]">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                await handleGoogleLocalLogin(e);
                setIsEmailLoginOpen(false);
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs text-[#6B7280] mb-1">Work or personal email</label>
                <input
                  type="email"
                  value={googleEmail}
                  onChange={(e) => setGoogleEmail(e.target.value)}
                  placeholder="you@company.com"
                  required
                  className={`w-full border rounded-xl px-3.5 py-2 text-xs outline-none focus:border-[#6C5CE7] ${
                    isDark ? 'bg-[#080912] border-[rgba(255,255,255,0.14)] text-white' : 'bg-[#F5F6FA] border-[rgba(15,23,42,0.12)] text-[#111827]'
                  }`}
                />
              </div>
              <div>
                <label className="block text-xs text-[#6B7280] mb-1">Display name (optional)</label>
                <input
                  type="text"
                  value={googleName}
                  onChange={(e) => setGoogleName(e.target.value)}
                  placeholder="Bhuvana Bhupathi"
                  className={`w-full border rounded-xl px-3.5 py-2 text-xs outline-none focus:border-[#6C5CE7] ${
                    isDark ? 'bg-[#080912] border-[rgba(255,255,255,0.14)] text-white' : 'bg-[#F5F6FA] border-[rgba(15,23,42,0.12)] text-[#111827]'
                  }`}
                />
              </div>
              <button
                type="submit"
                disabled={googleAuthLoading}
                className="w-full h-10 rounded-full bg-gradient-to-r from-[#7C6FF6] to-[#5B4BDF] text-white text-xs font-semibold flex items-center justify-center gap-2"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>{googleAuthLoading ? 'Signing in...' : 'Continue with Email'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
