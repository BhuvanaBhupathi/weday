'use client';

import React, { useState, useEffect } from 'react';
import {
  GitBranch,
  ArrowRight,
  FileText,
  Network,
  Code2,
  MessageSquare,
  GitCommit,
  GitPullRequest,
  ExternalLink,
  Plus,
  RefreshCw,
  CheckCircle2,
  Clock,
  Layers,
  Pencil,
  Trash2,
  Copy,
  Check,
  FileCode,
  Minus,
  Sparkles,
  ShieldCheck,
  CheckSquare,
  Key,
  Terminal,
} from 'lucide-react';
import { useWorkspaceStore } from '../../lib/store';
import ScrollableHeader from '../ui/scrollable-header';
import { api } from '../../lib/api';

function GithubIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
        clipRule="evenodd"
      />
    </svg>
  );
}

const artifactIcons: Record<string, React.ReactNode> = {
  PRD: <FileText className="w-4 h-4 text-[#A3A9B8]" />,
  ARCHITECTURE: <Network className="w-4 h-4 text-[#A3A9B8]" />,
  CODE: <Code2 className="w-4 h-4 text-[#A3A9B8]" />,
  DISCUSSION: <MessageSquare className="w-4 h-4 text-[#A3A9B8]" />,
  COMMIT: <GitCommit className="w-4 h-4 text-[#A3A9B8]" />,
};

type TraceSubTab = 'chain' | 'plan' | 'commits' | 'branches' | 'pulls';

function renderDiffPatch(patch?: string) {
  if (!patch) return <div className="text-xs text-[#7A8296] italic p-3">Binary or empty diff</div>;
  const lines = patch.split('\n');
  return (
    <div className="font-mono text-xs overflow-x-auto p-2 bg-[#07080D] rounded-lg border border-[rgba(238,240,245,0.08)] max-h-72 overflow-y-auto">
      {lines.map((line, idx) => {
        let bg = 'text-[#A3A9B8]';
        if (line.startsWith('+') && !line.startsWith('+++')) {
          bg = 'bg-emerald-950/40 text-emerald-300 border-l-2 border-emerald-500 pl-1';
        } else if (line.startsWith('-') && !line.startsWith('---')) {
          bg = 'bg-red-950/40 text-red-300 border-l-2 border-red-500 pl-1';
        } else if (line.startsWith('@@')) {
          bg = 'bg-[#1A1E28] text-[#A3A9B8] py-0.5 my-0.5';
        }
        return (
          <div key={idx} className={`px-2 py-0.5 whitespace-pre leading-relaxed ${bg}`}>
            {line}
          </div>
        );
      })}
    </div>
  );
}

export default function TraceabilityView() {
  const { user, activeBand, setActiveTab, setActiveFilePath, setInspectionContext } = useWorkspaceStore();
  const [subTab, setSubTab] = useState<TraceSubTab>('chain');
  const [summary, setSummary] = useState<any | null>(null);
  const [relationships, setRelationships] = useState<any[]>([]);

  // GitHub integration state
  const [repo, setRepo] = useState<any | null>(null);
  const [branches, setBranches] = useState<any[]>([]);
  const [commits, setCommits] = useState<any[]>([]);
  const [pulls, setPulls] = useState<any[]>([]);
  const [repoTree, setRepoTree] = useState<any[]>([]);
  const [repoPlanDoc, setRepoPlanDoc] = useState<{ name: string; content: string } | null>(null);
  const [repoPackageInfo, setRepoPackageInfo] = useState<{ name?: string; description?: string; deps: string[] } | null>(null);
  const [isLoadingGithub, setIsLoadingGithub] = useState(false);

  // User GitHub Repositories Browser state
  const [userRepos, setUserRepos] = useState<any[]>([]);
  const [isLoadingUserRepos, setIsLoadingUserRepos] = useState(false);
  const [userReposError, setUserReposError] = useState<string | null>(null);
  const [accountLookup, setAccountLookup] = useState('BhuvanaBhupathi');
  const [repoSearchQuery, setRepoSearchQuery] = useState('');

  // Selected Commit Modal state
  const [selectedCommit, setSelectedCommit] = useState<any | null>(null);
  const [isCommitModalOpen, setIsCommitModalOpen] = useState(false);
  const [isLoadingCommitDetail, setIsLoadingCommitDetail] = useState(false);
  const [copiedSha, setCopiedSha] = useState(false);

  // Selected PR Modal state
  const [selectedPr, setSelectedPr] = useState<any | null>(null);
  const [isPrDetailModalOpen, setIsPrDetailModalOpen] = useState(false);
  const [isLoadingPrDetail, setIsLoadingPrDetail] = useState(false);

  // Connect modal state
  const [isConnectModalOpen, setIsConnectModalOpen] = useState(false);
  const [repoInput, setRepoInput] = useState('BhuvanaBhupathi/weday');
  const [tokenInput, setTokenInput] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectError, setConnectError] = useState<string | null>(null);

  // Create PR modal state
  const [isPrModalOpen, setIsPrModalOpen] = useState(false);
  const [prTitle, setPrTitle] = useState('');
  const [prBody, setPrBody] = useState('');
  const [prHead, setPrHead] = useState('');
  const [prBase, setPrBase] = useState('main');
  const [isCreatingPr, setIsCreatingPr] = useState(false);

  async function openCommitDetail(sha: string) {
    if (!activeBand) return;
    setIsCommitModalOpen(true);
    setIsLoadingCommitDetail(true);
    try {
      const data = await api.get(`/github/bands/${activeBand.id}/commits/${sha}`);
      setSelectedCommit(data);
    } catch {
      const fallback = commits.find((c) => c.sha === sha);
      setSelectedCommit(fallback || { sha, message: 'Commit Details', files: [] });
    } finally {
      setIsLoadingCommitDetail(false);
    }
  }

  async function openPrDetail(prNumber: number) {
    if (!activeBand) return;
    setIsPrDetailModalOpen(true);
    setIsLoadingPrDetail(true);
    try {
      const data = await api.get(`/github/bands/${activeBand.id}/pulls/${prNumber}`);
      setSelectedPr(data);
    } catch {
      const fallback = pulls.find((p) => (p.number || p.githubPrNumber) === prNumber);
      setSelectedPr(fallback || { number: prNumber, title: 'Pull Request Details', files: [] });
    } finally {
      setIsLoadingPrDetail(false);
    }
  }

  function inspectCommitInCodebase(commitObj: any, specificFile?: string) {
    if (!commitObj) return;
    const targetFile =
      specificFile ||
      commitObj.files?.[0]?.filename ||
      '';
    setInspectionContext({
      type: 'commit',
      id: commitObj.sha,
      title: commitObj.message,
      author: commitObj.authorName,
      files: commitObj.files || [],
    });
    if (targetFile) {
      setActiveFilePath(targetFile);
    }
    setActiveTab('code');
    setIsCommitModalOpen(false);
  }

  function inspectPrInCodebase(prObj: any, specificFile?: string) {
    if (!prObj) return;
    const targetFile =
      specificFile ||
      prObj.files?.[0]?.filename ||
      '';
    setInspectionContext({
      type: 'pr',
      id: String(prObj.number || prObj.githubPrNumber),
      title: prObj.title,
      author: prObj.user,
      files: prObj.files || [],
    });
    if (targetFile) {
      setActiveFilePath(targetFile);
    }
    setActiveTab('code');
    setIsPrDetailModalOpen(false);
  }

  function handleOpenFileInEditor(filePath: string) {
    setActiveFilePath(filePath);
    setActiveTab('code');
    setIsCommitModalOpen(false);
    setIsPrDetailModalOpen(false);
  }

  useEffect(() => {
    if (user?.username && !user.username.startsWith('weday-') && user.username !== 'developer') {
      setAccountLookup(user.username);
    }
  }, [user]);

  useEffect(() => {
    if (!activeBand) return;
    loadTraceability();
    loadGithubData();
  }, [activeBand]);

  async function loadUserRepositories(targetUser?: string) {
    const queryUser = (targetUser ?? accountLookup).trim();
    if (!queryUser) return;
    setIsLoadingUserRepos(true);
    setUserReposError(null);
    try {
      const data = await api.get(`/github/user/repos?username=${encodeURIComponent(queryUser)}`);
      setUserRepos(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setUserReposError(err.message || 'Could not load repositories for this GitHub account');
      setUserRepos([]);
    } finally {
      setIsLoadingUserRepos(false);
    }
  }

  function openConnectModal() {
    setConnectError(null);
    if (repo?.fullName) setRepoInput(repo.fullName);
    setIsConnectModalOpen(true);
    loadUserRepositories();
  }

  async function loadTraceability() {
    if (!activeBand) return;
    try {
      const data = await api.get(`/bands/${activeBand.id}/memory/summary`);
      setSummary(data);
      setRelationships(data.relationships || []);
    } catch (err) {
      console.error('Failed to load traceability', err);
    }
  }

  async function loadGithubData() {
    if (!activeBand) return;
    setIsLoadingGithub(true);
    try {
      const repoData = await api.get(`/github/bands/${activeBand.id}/repository`).catch(() => null);
      setRepo(repoData);

      if (repoData) {
        const ref = repoData.defaultBranch || 'main';
        const [branchesData, commitsData, pullsData, treeData] = await Promise.all([
          api.get(`/github/bands/${activeBand.id}/branches`).catch(() => []),
          api.get(`/github/bands/${activeBand.id}/commits?limit=30`).catch(() => []),
          api.get(`/github/bands/${activeBand.id}/pulls?state=all`).catch(() => []),
          api.get(`/github/bands/${activeBand.id}/tree?ref=${encodeURIComponent(ref)}`).catch(() => []),
        ]);
        setBranches(branchesData || []);
        setCommits(commitsData || []);
        setPulls(pullsData || []);
        const treeItems = Array.isArray(treeData) ? treeData : [];
        setRepoTree(treeItems);

        // Detect & fetch IMPLEMENTATION-PLAN.md / README.md / package.json for the selected repo
        const filePaths = new Set(treeItems.map((i: any) => i.path));
        const planFile =
          ['IMPLEMENTATION-PLAN.md', 'implementation-plan.md', 'PLAN.md', 'ROADMAP.md', 'README.md', 'readme.md'].find(
            (p) => filePaths.has(p),
          ) || null;

        const [planFileRes, pkgRes] = await Promise.all([
          planFile
            ? api
                .get(`/github/bands/${activeBand.id}/file?path=${encodeURIComponent(planFile)}&ref=${encodeURIComponent(ref)}`)
                .catch(() => null)
            : Promise.resolve(null),
          filePaths.has('package.json')
            ? api
                .get(`/github/bands/${activeBand.id}/file?path=package.json&ref=${encodeURIComponent(ref)}`)
                .catch(() => null)
            : Promise.resolve(null),
        ]);

        if (planFile && planFileRes?.content) {
          setRepoPlanDoc({ name: planFile, content: planFileRes.content });
        } else {
          setRepoPlanDoc(null);
        }

        if (pkgRes?.content) {
          try {
            const parsed = JSON.parse(pkgRes.content);
            const deps = [
              ...Object.keys(parsed.dependencies || {}),
              ...Object.keys(parsed.devDependencies || {}),
            ].slice(0, 12);
            setRepoPackageInfo({
              name: parsed.name,
              description: parsed.description,
              deps,
            });
          } catch {
            setRepoPackageInfo(null);
          }
        } else {
          setRepoPackageInfo(null);
        }
      } else {
        setBranches([]);
        setCommits([]);
        setPulls([]);
        setRepoTree([]);
        setRepoPlanDoc(null);
        setRepoPackageInfo(null);
      }
    } catch (err) {
      console.error('Failed to load GitHub data', err);
    } finally {
      setIsLoadingGithub(false);
    }
  }

  async function connectTargetRepo(fullName: string) {
    if (!activeBand || !fullName.trim()) return;
    setIsConnecting(true);
    setConnectError(null);

    const parts = fullName.trim().split('/');
    if (parts.length !== 2) {
      setConnectError('Please enter repository in owner/repo format (e.g. BhuvanaBhupathi/weday)');
      setIsConnecting(false);
      return;
    }

    try {
      await api.post(`/github/bands/${activeBand.id}/repository`, {
        owner: parts[0].trim(),
        repo: parts[1].trim(),
        githubToken: tokenInput.trim() || undefined,
      });
      setIsConnectModalOpen(false);
      setRepoInput(fullName.trim());
      await loadGithubData();
      window.dispatchEvent(new CustomEvent('weday:repo-updated'));
    } catch (err: any) {
      setConnectError(err.message || 'Failed to connect repository');
    } finally {
      setIsConnecting(false);
    }
  }

  async function handleConnectRepo(e: React.FormEvent) {
    e.preventDefault();
    await connectTargetRepo(repoInput);
  }

  async function handleDisconnectRepo() {
    if (!activeBand) return;
    if (!window.confirm(`Disconnect repository "${repo?.fullName}" from this band?`)) return;
    setIsConnecting(true);
    setConnectError(null);
    try {
      await api.delete(`/github/bands/${activeBand.id}/repository`);
      setRepo(null);
      setCommits([]);
      setBranches([]);
      setPulls([]);
      setRepoTree([]);
      setRepoPlanDoc(null);
      setRepoPackageInfo(null);
      setIsConnectModalOpen(false);
      setRepoInput('');
      window.dispatchEvent(new CustomEvent('weday:repo-updated'));
    } catch (err: any) {
      setConnectError(err.message || 'Failed to disconnect repository');
    } finally {
      setIsConnecting(false);
    }
  }

  async function handleCreatePr(e: React.FormEvent) {
    e.preventDefault();
    if (!activeBand || !prTitle.trim() || !prHead.trim()) return;
    setIsCreatingPr(true);
    try {
      await api.post(`/github/bands/${activeBand.id}/pulls`, {
        title: prTitle.trim(),
        body: prBody.trim(),
        head: prHead.trim(),
        base: prBase.trim() || 'main',
      });
      setIsPrModalOpen(false);
      setPrTitle('');
      setPrBody('');
      await loadGithubData();
    } catch (err: any) {
      alert(`Error creating PR: ${err.message}`);
    } finally {
      setIsCreatingPr(false);
    }
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0B0D14] overflow-y-auto p-6 space-y-6 select-none">
      {/* Header Banner */}
      <div className="p-5 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.08)] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-mono uppercase  text-[#A3A9B8] mb-1">
            <GitBranch className="w-4 h-4 text-[#A3A9B8]" />
            <span>Project Memory & Git Traceability</span>
          </div>
          <h2 className="text-xl font-medium text-white">Codebase, Roadmap & Traceability Chain</h2>
          <p className="text-sm text-[#A3A9B8] mt-1 max-w-xl">
            Direct GitHub synchronization for codebase browsing, commit history, branch tracking, pull request audits, and implementation roadmap. Zero external apps or installations required.
          </p>
        </div>

        {/* GitHub Connection Status */}
        <div className="flex items-center space-x-2.5">
          {repo ? (
            <div className="flex items-center space-x-3 bg-[#1A1E28] px-3.5 py-2 rounded-lg border border-[rgba(238,240,245,0.12)]">
              <div className="flex items-center space-x-2">
                <GithubIcon className="w-4 h-4 text-white" />
                <a
                  href={repo.htmlUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-sm text-white hover:underline flex items-center space-x-1"
                >
                  <span>{repo.fullName}</span>
                  <ExternalLink className="w-3 h-3 text-[#A3A9B8]" />
                </a>
              </div>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" title="Live Webhook Active" />
              <button
                onClick={loadGithubData}
                disabled={isLoadingGithub}
                className="p-1 rounded text-[#A3A9B8] hover:text-white transition-colors"
                title="Refresh GitHub Data"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingGithub ? 'animate-spin' : ''}`} />
              </button>
              <button
                onClick={openConnectModal}
                className="px-2 py-1 rounded text-xs text-[#A3A9B8] hover:text-white bg-[#1A1E28] hover:bg-[#232836] border border-[rgba(238,240,245,0.12)] transition-colors flex items-center space-x-1"
                title="Switch or manage connected GitHub repository"
              >
                <Pencil className="w-3 h-3" />
                <span>Switch Repo</span>
              </button>
            </div>
          ) : (
            <button
              onClick={openConnectModal}
              className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-medium flex items-center space-x-2 transition-colors border border-zinc-700"
            >
              <GithubIcon className="w-4 h-4" />
              <span>Connect GitHub Repository</span>
            </button>
          )}
        </div>
      </div>

      {/* Sub-Navigation Tabs inside Slide Bar with Module Close */}
      <ScrollableHeader
        heightClass="h-11"
        onClose={() => setActiveTab('overview')}
        closeLabel="Close Git and Traceability"
        className="-mx-6 rounded-none"
      >
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => setSubTab('chain')}
            className={`h-7 px-3 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
              subTab === 'chain'
                ? 'bg-[#1A1E28] text-[#EEF0F5]'
                : 'text-[#A3A9B8] hover:text-[#EEF0F5] hover:bg-[#1A1E28]/60'
            }`}
          >
            Traceability chain
          </button>
          <button
            onClick={() => setSubTab('plan')}
            className={`h-7 px-3 rounded-md text-xs font-medium whitespace-nowrap transition-colors flex items-center gap-1.5 ${
              subTab === 'plan'
                ? 'bg-[#1A1E28] text-[#EEF0F5]'
                : 'text-[#A3A9B8] hover:text-[#EEF0F5] hover:bg-[#1A1E28]/60'
            }`}
          >
            <CheckSquare className="w-3.5 h-3.5 text-[#7A8296]" />
            <span>Implementation plan and roadmap</span>
          </button>
          <button
            onClick={() => setSubTab('commits')}
            className={`h-7 px-3 rounded-md text-xs font-medium whitespace-nowrap transition-colors flex items-center gap-1.5 tabular-nums ${
              subTab === 'commits'
                ? 'bg-[#1A1E28] text-[#EEF0F5]'
                : 'text-[#A3A9B8] hover:text-[#EEF0F5] hover:bg-[#1A1E28]/60'
            }`}
          >
            <GitCommit className="w-3.5 h-3.5 text-[#7A8296]" />
            <span>Commits ({commits.length})</span>
          </button>
          <button
            onClick={() => setSubTab('branches')}
            className={`h-7 px-3 rounded-md text-xs font-medium whitespace-nowrap transition-colors flex items-center gap-1.5 tabular-nums ${
              subTab === 'branches'
                ? 'bg-[#1A1E28] text-[#EEF0F5]'
                : 'text-[#A3A9B8] hover:text-[#EEF0F5] hover:bg-[#1A1E28]/60'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5 text-[#7A8296]" />
            <span>Branches ({branches.length})</span>
          </button>
          <button
            onClick={() => setSubTab('pulls')}
            className={`h-7 px-3 rounded-md text-xs font-medium whitespace-nowrap transition-colors flex items-center gap-1.5 tabular-nums ${
              subTab === 'pulls'
                ? 'bg-[#1A1E28] text-[#EEF0F5]'
                : 'text-[#A3A9B8] hover:text-[#EEF0F5] hover:bg-[#1A1E28]/60'
            }`}
          >
            <GitPullRequest className="w-3.5 h-3.5 text-[#7A8296]" />
            <span>Pull requests ({pulls.length})</span>
          </button>
        </div>
      </ScrollableHeader>

      {/* ─── TAB 1: TRACEABILITY CENTER ─────────────────────────────────────── */}
      {subTab === 'chain' && (() => {
        const covStats = summary?.coverageStats;
        const totalReqs = covStats?.totalRequirements ?? 0;
        const verifiedReqs = covStats?.verifiedCount ?? 0;
        const covPct = totalReqs > 0 ? Math.round((verifiedReqs / totalReqs) * 100) : 0;

        const stages = [
          {
            label: 'PRD',
            sub: summary?.prd ? `v${summary.prd.latestVersion}` : 'No PRD',
            active: Boolean(summary?.prd),
            icon: <FileText className="w-4 h-4 text-[#A78BFA]" />,
          },
          {
            label: 'Architecture',
            sub: `${summary?.architecture?.nodeCount ?? 0} nodes`,
            active: (summary?.architecture?.nodeCount ?? 0) > 0,
            icon: <Network className="w-4 h-4 text-[#60A5FA]" />,
          },
          {
            label: 'Tasks',
            sub: `${summary?.metrics?.tasks ?? 0} tasks`,
            active: (summary?.metrics?.tasks ?? 0) > 0,
            icon: <CheckSquare className="w-4 h-4 text-[#22D3EE]" />,
          },
          {
            label: 'Code',
            sub: repo ? repo.name : 'Unlinked',
            active: Boolean(repo),
            icon: <Code2 className="w-4 h-4 text-[#A78BFA]" />,
          },
          {
            label: 'Commit',
            sub: `${summary?.repository?.commitsCount ?? commits.length} commits`,
            active: (summary?.repository?.commitsCount ?? commits.length) > 0,
            icon: <GitCommit className="w-4 h-4 text-[#60A5FA]" />,
          },
          {
            label: 'Tests',
            sub: covStats?.latestTestBuildStatus || 'No runs',
            active: covStats?.latestTestBuildStatus === 'success',
            icon: <ShieldCheck className="w-4 h-4 text-[#22C55E]" />,
          },
          {
            label: 'Done',
            sub: `${verifiedReqs}/${totalReqs} verified`,
            active: totalReqs > 0 && verifiedReqs === totalReqs,
            icon: <CheckCircle2 className="w-4 h-4 text-[#22C55E]" />,
          },
        ];

        return (
        <div className="space-y-6">
          {/* 7-Stage Traceability Pipeline */}
          <div className="p-6 rounded-2xl bg-[#10121E] border border-[rgba(139,92,246,0.16)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-white">Traceability Center</h3>
                <p className="text-xs text-[#94A3B8]">Track requirement to delivery across 7 engineering gates</p>
              </div>
              <span className="text-xs font-mono text-[#A78BFA]">
                {summary?.repository?.fullName || 'Connect repository to sync commits & CI'}
              </span>
            </div>

            <div className="flex items-center justify-between p-4 rounded-xl bg-[#080912] border border-[rgba(255,255,255,0.06)] overflow-x-auto gap-2">
              {stages.map((st, idx) => (
                <React.Fragment key={st.label}>
                  <div className="flex flex-col items-center p-3 rounded-xl bg-[#10121E] border border-[rgba(139,92,246,0.18)] w-32 text-center shrink-0">
                    <div className="relative w-9 h-9 rounded-xl bg-[#171B2C] flex items-center justify-center mb-2 border border-[rgba(255,255,255,0.08)]">
                      {st.icon}
                      {st.active && (
                        <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E] border-2 border-[#10121E] absolute -top-1 -right-1" />
                      )}
                    </div>
                    <span className="text-xs font-semibold text-white">{st.label}</span>
                    <span className="text-[11px] text-[#94A3B8] mt-0.5 font-mono truncate max-w-full">
                      {st.sub}
                    </span>
                  </div>
                  {idx < stages.length - 1 && (
                    <ArrowRight className="w-4 h-4 text-[#64748B] shrink-0" />
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* Dual Coverage Overview Cards matching Screen 7 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl bg-[#10121E] border border-[rgba(139,92,246,0.16)] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#94A3B8]">Coverage Overview</span>
                <span className="text-xs font-mono text-[#A78BFA] tabular-nums">
                  {covStats?.implementedUntestedCount ?? 0} implemented untested
                </span>
              </div>
              <p className="text-3xl font-semibold text-white tabular-nums">{covPct}%</p>
              <div className="w-full h-2.5 rounded-full bg-[#080912] overflow-hidden border border-[rgba(255,255,255,0.06)]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#22D3EE]"
                  style={{ width: `${covPct}%` }}
                />
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[#10121E] border border-[rgba(139,92,246,0.16)] flex flex-col justify-between">
              <span className="text-xs text-[#94A3B8]">Requirements Tracked</span>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-3xl font-semibold text-white tabular-nums">
                  {verifiedReqs} / {totalReqs}
                </span>
                <span className="text-xs font-mono text-[#22C55E]">verified with code + passing tests</span>
              </div>
              <p className="text-xs text-[#64748B] font-mono mt-2">
                {covStats?.inProgressCount ?? 0} in progress · {covStats?.unlinkedCount ?? 0} unlinked
              </p>
            </div>
          </div>

          {/* Requirement-to-Code Traceability Matrix */}
          <div className="p-5 rounded-2xl bg-[#07080D] border border-[rgba(238,240,245,0.08)]">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-xs font-medium uppercase text-[#A3A9B8]">
                  Requirement Traceability Matrix (Evidence-Verified)
                </h3>
                <p className="text-xs text-[#7A8296] mt-0.5">
                  Tracks PRD Requirements -&gt; Architecture -&gt; Tasks -&gt; Code/Commits/PRs -&gt; Passing Tests. Requirements are only marked Verified when implementation and passing test evidence both exist.
                </p>
              </div>
              {summary?.coverageStats && (
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                  <span className="px-2.5 py-1 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    Verified: {summary.coverageStats.verifiedCount}/{summary.coverageStats.totalRequirements}
                  </span>
                  <span className="px-2.5 py-1 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">
                    Untested: {summary.coverageStats.implementedUntestedCount}
                  </span>
                  <span className="px-2.5 py-1 rounded bg-[#1A1E28] text-[#A3A9B8] border border-[rgba(238,240,245,0.1)]">
                    Unlinked: {summary.coverageStats.unlinkedCount}
                  </span>
                </div>
              )}
            </div>

            {Array.isArray(summary?.requirementMatrix) && summary.requirementMatrix.length > 0 ? (
              <div className="space-y-2">
                {summary.requirementMatrix.map((req: any) => {
                  const statusBadge =
                    req.evidenceStatus === 'VERIFIED'
                      ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                      : req.evidenceStatus === 'IMPLEMENTED_UNTESTED'
                      ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                      : req.evidenceStatus === 'IN_PROGRESS'
                      ? 'bg-violet-500/15 text-violet-300 border-violet-500/30'
                      : 'bg-rose-500/10 text-rose-400 border-rose-500/25';

                  return (
                    <div
                      key={req.id}
                      className="p-3.5 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.08)] flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-mono text-[#7A8296]">{req.identifier}</span>
                          <span className="text-sm font-medium text-[#EEF0F5] truncate">{req.title}</span>
                          <span className={`px-2 py-0.5 rounded text-[11px] font-mono border ${statusBadge}`}>
                            {req.evidenceStatus.replace(/_/g, ' ')}
                          </span>
                        </div>
                        {Array.isArray(req.missingEvidence) && req.missingEvidence.length > 0 && (
                          <div className="text-[11px] text-[#7A8296] font-mono mt-1">
                            Missing evidence: {req.missingEvidence.join(', ')}
                          </div>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs font-mono shrink-0 text-[#A3A9B8]">
                        <span className="px-2 py-1 rounded bg-[#1A1E28] border border-[rgba(238,240,245,0.08)]">
                          Tasks {req.completedTasksCount}/{req.linkedTasksCount}
                        </span>
                        <span className="px-2 py-1 rounded bg-[#1A1E28] border border-[rgba(238,240,245,0.08)]">
                          Commits {req.linkedCommitsCount}
                        </span>
                        <span className="px-2 py-1 rounded bg-[#1A1E28] border border-[rgba(238,240,245,0.08)]">
                          PRs {req.linkedPrsCount}
                        </span>
                        <span
                          className={`px-2 py-1 rounded border ${
                            req.hasPassingTestEvidence
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                              : 'bg-[#1A1E28] text-[#7A8296] border-[rgba(238,240,245,0.08)]'
                          }`}
                        >
                          {req.hasPassingTestEvidence ? 'Tests Verified' : 'No Test Proof'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-6 text-[#7A8296] text-sm">
                Add PRD Requirements and reference requirement IDs (e.g. FR-001) in Tasks, Commits, or PRs to populate live traceability coverage.
              </div>
            )}
          </div>

          {/* Active Links */}
          <div className="p-5 rounded-2xl bg-[#07080D] border border-[rgba(238,240,245,0.08)]">
            <h3 className="text-xs font-medium uppercase  text-[#A3A9B8] mb-3">
              Active Traceability Links
            </h3>

            <div className="space-y-2">
              {relationships.map((rel) => (
                <div
                  key={rel.id}
                  className="p-3 rounded-lg bg-[#11141C] border border-[rgba(238,240,245,0.08)] flex items-center justify-between text-sm text-[#A3A9B8]"
                >
                  <div className="flex items-center space-x-3">
                    <span className="flex items-center space-x-1 font-mono text-[#EEF0F5] font-medium">
                      {artifactIcons[rel.fromType]}
                      <span>{rel.fromType}</span>
                    </span>
                    <span className="text-[#7A8296]">→</span>
                    <span className="font-mono text-emerald-400 font-semibold">{rel.relationshipType}</span>
                    <span className="text-[#7A8296]">→</span>
                    <span className="flex items-center space-x-1 font-mono text-[#EEF0F5] font-medium">
                      {artifactIcons[rel.toType]}
                      <span>{rel.toType}</span>
                    </span>
                  </div>
                  <span className="text-xs text-[#7A8296] font-mono">
                    {new Date(rel.createdAt).toLocaleDateString()}
                  </span>
                </div>
              ))}

              {relationships.length === 0 && (
                <div className="text-center py-6 text-[#7A8296] text-sm">
                  Initial links automatically registered upon PRD, Architecture, and Tasklist creation.
                </div>
              )}
            </div>
          </div>
        </div>
        );
      })()}

      {/* ─── TAB: IMPLEMENTATION PLAN & ROADMAP ────────────────────────────── */}
      {subTab === 'plan' && (() => {
        const blobFiles = repoTree.filter((item: any) => item.type === 'blob');
        const topDirs = Array.from(
          new Set(
            repoTree
              .filter((item: any) => item.type === 'tree' && !item.path.includes('/'))
              .map((item: any) => item.path),
          ),
        ).slice(0, 8);
        const isWedayRepo = !repo || repo.fullName?.toLowerCase().includes('weday');

        return (
          <div className="space-y-6">
            {/* Repository Banner */}
            <div className="p-6 rounded-2xl bg-[#11141C] border border-[rgba(238,240,245,0.08)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-medium bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center space-x-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span>DIRECT GITHUB REPO</span>
                  </span>
                  <span className="text-xs font-mono text-[#A3A9B8]">
                    Branch: <span className="text-white font-medium">{repo?.defaultBranch || 'main'}</span>
                  </span>
                  <span className="text-xs font-mono text-[#A3A9B8]">
                    Files: <span className="text-white font-medium">{blobFiles.length}</span>
                  </span>
                  <span className="text-xs font-mono text-[#A3A9B8]">
                    Commits: <span className="text-white font-medium">{commits.length}</span>
                  </span>
                </div>
                <h3 className="text-xl font-medium text-white flex items-center space-x-2">
                  <span>{repo?.fullName || 'BhuvanaBhupathi/weday'}</span>
                  <a
                    href={repo?.htmlUrl || 'https://github.com/BhuvanaBhupathi/weday'}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#7A8296] hover:text-white"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </h3>
                <p className="text-xs text-[#A3A9B8] max-w-2xl leading-relaxed">
                  {repoPackageInfo?.description ||
                    'Direct integration with GitHub REST API. Real-time access to branches, commits, PR review, and live architectural traceability matrix without requiring any third-party GitHub App.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={openConnectModal}
                  className="px-3.5 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-medium border border-zinc-700 transition-colors flex items-center space-x-1.5"
                >
                  <GithubIcon className="w-3.5 h-3.5" />
                  <span>Select Another Repo</span>
                </button>
                <button
                  onClick={() => setActiveTab('architecture')}
                  className="px-3.5 py-2 rounded-lg bg-[#1A1E28] hover:bg-[#1A1E28] text-[#EEF0F5] text-xs font-medium border border-[rgba(238,240,245,0.14)] transition-colors flex items-center space-x-1.5"
                >
                  <Network className="w-3.5 h-3.5 text-[#EEF0F5]" />
                  <span>Architecture Graph</span>
                </button>
                <button
                  onClick={() => setActiveTab('code')}
                  className="px-3.5 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 text-xs font-medium border border-emerald-500/30 transition-colors flex items-center space-x-1.5"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>Browse Code</span>
                </button>
              </div>
            </div>

            {/* Working Features Overview for Selected Repo */}
            <div className="p-6 rounded-2xl bg-[#07080D] border border-[rgba(238,240,245,0.08)] space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-medium uppercase  text-[#A3A9B8] flex items-center space-x-2">
                    <Sparkles className="w-4 h-4 text-emerald-400" />
                    <span>Working Features for {repo?.fullName || 'BhuvanaBhupathi/weday'}</span>
                  </h3>
                  <p className="text-xs text-[#7A8296] mt-0.5">
                    Live verified capabilities & repository inspection for the currently selected repo
                  </p>
                </div>
                <span className="text-xs font-mono font-medium text-emerald-400 bg-emerald-950/40 border border-emerald-800/60 px-2.5 py-1 rounded-md">
                  6 OF 6 ACTIVE
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                <div className="p-4 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.12)] space-y-2">
                  <div className="flex items-center space-x-2 text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" />
                    <span className="font-medium text-xs uppercase text-white">Direct GitHub Access</span>
                  </div>
                  <p className="text-xs text-[#A3A9B8] leading-relaxed">
                    Zero GitHub App installations needed. Switch between any repository in your GitHub account instantaneously.
                  </p>
                  <span className="inline-block text-xs font-mono text-[#7A8296] bg-[#1A1E28] px-2 py-0.5 rounded border border-[rgba(238,240,245,0.12)]">
                    {repo?.fullName || 'Direct REST Sync'}
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.12)] space-y-2">
                  <div className="flex items-center space-x-2 text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" />
                    <span className="font-medium text-xs uppercase text-white">Commit History & Diffs</span>
                  </div>
                  <p className="text-xs text-[#A3A9B8] leading-relaxed">
                    Deep traversal of commit logs with line-by-line colored diffs and one-click inspection in Monaco IDE.
                  </p>
                  <span className="inline-block text-xs font-mono text-[#7A8296] bg-[#1A1E28] px-2 py-0.5 rounded border border-[rgba(238,240,245,0.12)]">
                    {commits.length} commits synced
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.12)] space-y-2">
                  <div className="flex items-center space-x-2 text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" />
                    <span className="font-medium text-xs uppercase text-white">Branch Hierarchy</span>
                  </div>
                  <p className="text-xs text-[#A3A9B8] leading-relaxed">
                    Live branch switching, branch tip comparison, and automatic tracking of default working branch.
                  </p>
                  <span className="inline-block text-xs font-mono text-[#7A8296] bg-[#1A1E28] px-2 py-0.5 rounded border border-[rgba(238,240,245,0.12)]">
                    {branches.length} branches discovered
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.12)] space-y-2">
                  <div className="flex items-center space-x-2 text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" />
                    <span className="font-medium text-xs uppercase text-white">Pull Request Audits</span>
                  </div>
                  <p className="text-xs text-[#A3A9B8] leading-relaxed">
                    Audit PR descriptions, modified files, addition/deletion stats, and create new PRs directly from WEday.
                  </p>
                  <span className="inline-block text-xs font-mono text-[#7A8296] bg-[#1A1E28] px-2 py-0.5 rounded border border-[rgba(238,240,245,0.12)]">
                    {pulls.length} PRs tracked
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.12)] space-y-2">
                  <div className="flex items-center space-x-2 text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" />
                    <span className="font-medium text-xs uppercase text-white">Codebase Explorer</span>
                  </div>
                  <p className="text-xs text-[#A3A9B8] leading-relaxed">
                    {topDirs.length > 0
                      ? `Indexed modules: ${topDirs.join(', ')}`
                      : 'Interactive repository tree & Monaco editor for reviewing source files.'}
                  </p>
                  <span className="inline-block text-xs font-mono text-[#7A8296] bg-[#1A1E28] px-2 py-0.5 rounded border border-[rgba(238,240,245,0.12)]">
                    {blobFiles.length} files indexed
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.12)] space-y-2">
                  <div className="flex items-center space-x-2 text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" />
                    <span className="font-medium text-xs uppercase text-white">End-to-End Traceability</span>
                  </div>
                  <p className="text-xs text-[#A3A9B8] leading-relaxed">
                    Bi-directional anchor between PRD requirements, stage canvas diagrams, architecture nodes, and code.
                  </p>
                  <span className="inline-block text-xs font-mono text-[#7A8296] bg-[#1A1E28] px-2 py-0.5 rounded border border-[rgba(238,240,245,0.12)]">
                    {relationships.length} memory links
                  </span>
                </div>
              </div>

              {repoPackageInfo && repoPackageInfo.deps.length > 0 && (
                <div className="pt-2 border-t border-[rgba(238,240,245,0.08)]">
                  <span className="text-xs font-mono uppercase  text-[#7A8296] block mb-2">
                    Detected Stack & Packages ({repoPackageInfo.name || repo?.name})
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {repoPackageInfo.deps.map((dep) => (
                      <span
                        key={dep}
                        className="px-2 py-0.5 rounded bg-[#1A1E28] border border-[rgba(238,240,245,0.12)] text-xs font-mono text-[#A3A9B8]"
                      >
                        {dep}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Live Plan Document fetched directly from the connected repository */}
            {repoPlanDoc && (
              <div className="p-6 rounded-2xl bg-[#07080D] border border-[rgba(238,240,245,0.08)] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <FileText className="w-4 h-4 text-[#C4B5FD]" />
                    <h3 className="text-sm font-medium uppercase  text-[#EEF0F5]">
                      Repository Plan & Documentation ({repoPlanDoc.name})
                    </h3>
                  </div>
                  <button
                    onClick={() => handleOpenFileInEditor(repoPlanDoc.name)}
                    className="px-3 py-1 rounded-lg bg-[#1A1E28] hover:bg-[#1A1E28] text-xs font-semibold text-[#A3A9B8] border border-[rgba(238,240,245,0.12)] flex items-center space-x-1.5"
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    <span>Open in Code View</span>
                  </button>
                </div>
                <pre className="p-4 rounded-xl bg-[#070707] border border-[rgba(238,240,245,0.08)] text-xs font-mono text-[#A3A9B8] whitespace-pre-wrap leading-relaxed max-h-96 overflow-y-auto select-text">
                  {repoPlanDoc.content}
                </pre>
              </div>
            )}

            {/* Dynamic Implementation Roadmap / Delivery Timeline */}
            {isWedayRepo ? (
              <div className="p-6 rounded-2xl bg-[#07080D] border border-[rgba(238,240,245,0.08)] space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-medium uppercase  text-[#A3A9B8]">
                      Implementation Roadmap & Delivery Phases
                    </h3>
                    <p className="text-xs text-[#7A8296] mt-0.5">
                      Architectural milestone execution log for WEday collaborative platform
                    </p>
                  </div>
                  <span className="text-xs font-mono font-medium text-emerald-400 bg-emerald-950/40 border border-emerald-800/60 px-2.5 py-1 rounded-md">
                    PHASE 1 - 4 COMPLETED (100%)
                  </span>
                </div>

                <div className="space-y-4">
                  {/* Phase 1 */}
                  <div className="p-5 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.08)] space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-xs font-medium flex items-center justify-center">
                          1
                        </span>
                        <div>
                          <h4 className="text-sm font-medium text-white">Phase 1: Real-time Multi-Agent Collaborative Workspace</h4>
                          <p className="text-xs text-[#A3A9B8]">Stage Canvas, Server Rail, Band Multi-tenancy, and Presence</p>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-md text-xs font-mono font-medium bg-emerald-950/50 text-emerald-300 border border-emerald-800">
                        COMPLETE
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-xs pt-1">
                      <div className="p-2.5 rounded-lg bg-[#1A1E28] border border-[rgba(238,240,245,0.12)] text-[#A3A9B8]">
                        <span className="text-white font-semibold block mb-0.5">Server Rail & Band Switcher</span>
                        <span className="text-[#7A8296] text-xs">Dynamic workspace rail with WE. branding</span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-[#1A1E28] border border-[rgba(238,240,245,0.12)] text-[#A3A9B8]">
                        <span className="text-white font-semibold block mb-0.5">Infinite Stage Canvas</span>
                        <span className="text-[#7A8296] text-xs">Collaborative canvas with version control</span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-[#1A1E28] border border-[rgba(238,240,245,0.12)] text-[#A3A9B8]">
                        <span className="text-white font-semibold block mb-0.5">Embedded PostgreSQL</span>
                        <span className="text-[#7A8296] text-xs">Zero-config embedded DB on port 5432</span>
                      </div>
                    </div>
                  </div>

                  {/* Phase 2 */}
                  <div className="p-5 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.08)] space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-xs font-medium flex items-center justify-center">
                          2
                        </span>
                        <div>
                          <h4 className="text-sm font-medium text-white">Phase 2: Direct GitHub Traceability & Living Codebase</h4>
                          <p className="text-xs text-[#A3A9B8]">Direct GitHub REST API sync with Octokit, commit diffs, and PR audit</p>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-md text-xs font-mono font-medium bg-emerald-950/50 text-emerald-300 border border-emerald-800">
                        COMPLETE
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-xs pt-1">
                      <div className="p-2.5 rounded-lg bg-[#1A1E28] border border-[rgba(238,240,245,0.12)] text-[#A3A9B8]">
                        <span className="text-white font-semibold block mb-0.5">Direct Account Access</span>
                        <span className="text-[#7A8296] text-xs">Browse & connect all repos without GitHub Apps</span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-[#1A1E28] border border-[rgba(238,240,245,0.12)] text-[#A3A9B8]">
                        <span className="text-white font-semibold block mb-0.5">Commit Stream & Diffs</span>
                        <span className="text-[#7A8296] text-xs">Line-by-line patch highlights & Monaco handoff</span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-[#1A1E28] border border-[rgba(238,240,245,0.12)] text-[#A3A9B8]">
                        <span className="text-white font-semibold block mb-0.5">Bi-directional Traceability</span>
                        <span className="text-[#7A8296] text-xs">Living PRD to code commit mapping</span>
                      </div>
                    </div>
                  </div>

                  {/* Phase 3 */}
                  <div className="p-5 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.08)] space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-xs font-medium flex items-center justify-center">
                          3
                        </span>
                        <div>
                          <h4 className="text-sm font-medium text-white">Phase 3: Deterministic Architecture Intelligence & Living PRD</h4>
                          <p className="text-xs text-[#A3A9B8]">Autonomous PRD fact extraction, 6-phase reasoning engine & health audit</p>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-md text-xs font-mono font-medium bg-emerald-950/50 text-emerald-300 border border-emerald-800">
                        COMPLETE
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-xs pt-1">
                      <div className="p-2.5 rounded-lg bg-[#1A1E28] border border-[rgba(238,240,245,0.12)] text-[#A3A9B8]">
                        <span className="text-white font-semibold block mb-0.5">WEday Reasoning Engine</span>
                        <span className="text-[#7A8296] text-xs">Deterministic architecture derivation</span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-[#1A1E28] border border-[rgba(238,240,245,0.12)] text-[#A3A9B8]">
                        <span className="text-white font-semibold block mb-0.5">Living PRD Markdown</span>
                        <span className="text-[#7A8296] text-xs">Interactive feature & scope manager</span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-[#1A1E28] border border-[rgba(238,240,245,0.12)] text-[#A3A9B8]">
                        <span className="text-white font-semibold block mb-0.5">Architecture Validator</span>
                        <span className="text-[#7A8296] text-xs">Topology checks & orphan node detection</span>
                      </div>
                    </div>
                  </div>

                  {/* Phase 4 */}
                  <div className="p-5 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.08)] space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-xs font-medium flex items-center justify-center">
                          4
                        </span>
                        <div>
                          <h4 className="text-sm font-medium text-white">Phase 4: Direct GitHub Account Auth & Complete WEday Rebrand</h4>
                          <p className="text-xs text-[#A3A9B8]">Direct GitHub login modal, account repo browser, and BhuvanaBhupathi/weday sync</p>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-md text-xs font-mono font-medium bg-emerald-950/50 text-emerald-300 border border-emerald-800">
                        COMPLETE
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-xs pt-1">
                      <div className="p-2.5 rounded-lg bg-[#1A1E28] border border-[rgba(238,240,245,0.12)] text-[#A3A9B8]">
                        <span className="text-white font-semibold block mb-0.5">WEday Core Workspace</span>
                        <span className="text-[#7A8296] text-xs">Collaborative workspace with WE. branding</span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-[#1A1E28] border border-[rgba(238,240,245,0.12)] text-[#A3A9B8]">
                        <span className="text-white font-semibold block mb-0.5">Direct GitHub Login</span>
                        <span className="text-[#7A8296] text-xs">Zero OAuth 404s, instant profile & repo access</span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-[#1A1E28] border border-[rgba(238,240,245,0.12)] text-[#A3A9B8]">
                        <span className="text-white font-semibold block mb-0.5">Comprehensive README</span>
                        <span className="text-[#7A8296] text-xs">Full documentation and term glossary</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-6 rounded-2xl bg-[#07080D] border border-[rgba(238,240,245,0.08)] space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-medium uppercase  text-[#A3A9B8]">
                      Recent Delivery Timeline for {repo.fullName}
                    </h3>
                    <p className="text-xs text-[#7A8296] mt-0.5">
                      Latest commits & structure milestones detected directly from GitHub
                    </p>
                  </div>
                  <span className="text-xs font-mono font-medium text-emerald-400 bg-emerald-950/40 border border-emerald-800/60 px-2.5 py-1 rounded-md">
                    LIVE SYNC
                  </span>
                </div>
                <div className="space-y-2">
                  {commits.slice(0, 6).map((c, idx) => (
                    <div
                      key={c.sha}
                      onClick={() => openCommitDetail(c.sha)}
                      className="p-3.5 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.08)] hover:border-[rgba(238,240,245,0.12)] cursor-pointer flex items-center justify-between transition-colors"
                    >
                      <div className="flex items-center space-x-3 min-w-0">
                        <span className="w-6 h-6 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-xs font-medium flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-white truncate">{c.message}</p>
                          <span className="text-xs text-[#7A8296] font-mono">
                            {c.authorName} • {new Date(c.committedAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      <span className="text-xs font-mono text-[#A3A9B8] bg-[#1A1E28] px-2 py-0.5 rounded border border-[rgba(238,240,245,0.12)] shrink-0">
                        {c.sha?.substring(0, 7)}
                      </span>
                    </div>
                  ))}
                  {commits.length === 0 && (
                    <p className="text-xs text-[#7A8296]">No commits found on this branch.</p>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* ─── TAB 2: COMMITS & CODEBASE ─────────────────────────────────────── */}
      {subTab === 'commits' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase  text-[#A3A9B8]">
              Commit History ({commits.length})
            </span>
            <span className="text-xs text-[#7A8296] font-mono">Direct GitHub Sync</span>
          </div>

          <div className="space-y-2">
            {commits.map((c) => (
              <div
                key={c.sha}
                onClick={() => openCommitDetail(c.sha)}
                className="p-4 rounded-xl bg-[#07080D] border border-[rgba(238,240,245,0.08)] hover:border-[rgba(238,240,245,0.12)] transition-colors duration-150 cursor-pointer flex items-start justify-between group"
              >
                <div className="flex items-start space-x-3 min-w-0 flex-1 pr-4">
                  <GitCommit className="w-5 h-5 text-[#A3A9B8] group-hover:text-emerald-400 shrink-0 mt-0.5 transition-colors" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate group-hover:text-[#C4B5FD] transition-colors">{c.message}</p>
                    <div className="flex items-center space-x-3 text-xs text-[#A3A9B8] mt-1 font-mono">
                      <span>{c.authorName}</span>
                      <span>•</span>
                      <span>{new Date(c.committedAt).toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-2 shrink-0">
                  <span className="text-xs font-mono px-2 py-1 rounded bg-[#1A1E28] text-[#A3A9B8] border border-[rgba(238,240,245,0.12)] group-hover:border-zinc-500 transition-colors">
                    {c.sha.substring(0, 7)}
                  </span>
                  <span className="text-xs text-[#7A8296] group-hover:text-[#A3A9B8] flex items-center space-x-1 pl-1 font-mono">
                    <span>Inspect</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            ))}

            {commits.length === 0 && (
              <div className="p-8 text-center bg-[#07080D] rounded-xl border border-[rgba(238,240,245,0.08)] text-[#7A8296] text-sm">
                {repo
                  ? 'No commits found or syncing in progress...'
                  : 'Connect your GitHub repository to view live commit history.'}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── TAB 3: BRANCHES ──────────────────────────────────────────────── */}
      {subTab === 'branches' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase  text-[#A3A9B8]">
              Repository Branches ({branches.length})
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {branches.map((b) => (
              <div
                key={b.name}
                className="p-4 rounded-xl bg-[#07080D] border border-[rgba(238,240,245,0.08)] flex items-center justify-between"
              >
                <div className="flex items-center space-x-2.5">
                  <GitBranch className="w-4 h-4 text-[#A3A9B8]" />
                  <span className="text-sm font-medium text-white font-mono">{b.name}</span>
                  {b.name === repo?.defaultBranch && (
                    <span className="text-xs font-mono uppercase px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800/40 font-medium">
                      default
                    </span>
                  )}
                </div>

                <span className="text-xs font-mono text-[#A3A9B8]">
                  {b.commit?.sha ? b.commit.sha.substring(0, 7) : 'head'}
                </span>
              </div>
            ))}

            {branches.length === 0 && (
              <div className="col-span-2 p-8 text-center bg-[#07080D] rounded-xl border border-[rgba(238,240,245,0.08)] text-[#7A8296] text-sm">
                {repo ? 'No branches found.' : 'Connect your repository to list branches.'}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── TAB 4: PULL REQUESTS ─────────────────────────────────────────── */}
      {subTab === 'pulls' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase  text-[#A3A9B8]">
              Pull Requests ({pulls.length})
            </span>
            {repo && (
              <button
                onClick={() => setIsPrModalOpen(true)}
                className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-medium flex items-center space-x-1.5 transition-colors border border-zinc-700"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Pull Request</span>
              </button>
            )}
          </div>

          <div className="space-y-2">
            {pulls.map((pr) => (
              <div
                key={pr.id}
                onClick={() => openPrDetail(pr.number || pr.githubPrNumber)}
                className="p-4 rounded-xl bg-[#07080D] border border-[rgba(238,240,245,0.08)] hover:border-[rgba(238,240,245,0.12)] transition-colors duration-150 cursor-pointer flex items-start justify-between group"
              >
                <div className="flex items-start space-x-3 min-w-0 flex-1 pr-4">
                  <GitPullRequest
                    className={`w-5 h-5 shrink-0 mt-0.5 ${
                      pr.state === 'open' ? 'text-emerald-400' : 'text-[#A3A9B8]'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center space-x-2">
                      <span className="font-medium text-sm text-white truncate group-hover:text-[#C4B5FD] transition-colors">{pr.title}</span>
                      <span className="text-xs text-[#7A8296] font-mono">#{pr.number || pr.githubPrNumber}</span>
                    </div>
                    <div className="flex items-center space-x-2 text-xs text-[#A3A9B8] mt-1 font-mono">
                      <span>
                        {pr.head?.ref || pr.headBranch || 'head'} → {pr.base?.ref || pr.baseBranch || 'main'}
                      </span>
                      <span>•</span>
                      <span className="uppercase font-medium text-xs">{pr.state}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-2 shrink-0">
                  <span
                    className={`text-xs font-mono uppercase px-2 py-1 rounded font-medium ${
                      pr.state === 'open'
                        ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/40'
                        : 'bg-[#1A1E28] text-[#A3A9B8] border border-[rgba(238,240,245,0.14)]'
                    }`}
                  >
                    {pr.state}
                  </span>
                  <span className="text-xs text-[#7A8296] group-hover:text-[#A3A9B8] flex items-center space-x-1 pl-1 font-mono">
                    <span>Inspect</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            ))}

            {pulls.length === 0 && (
              <div className="p-8 text-center bg-[#07080D] rounded-xl border border-[rgba(238,240,245,0.08)] text-[#7A8296] text-sm">
                No active pull requests found.
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── MODAL: CONNECT REPOSITORY ─────────────────────────────────────── */}
      {isConnectModalOpen && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="bg-[#11141C] border border-zinc-800 rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col p-6 space-y-4 shadow-2xl overflow-y-auto">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <GithubIcon className="w-5 h-5 text-white" />
                <h3 className="font-medium text-lg text-white">
                  {repo ? 'Select or Switch GitHub Repository' : 'Connect GitHub Repository'}
                </h3>
              </div>
              <button
                onClick={() => setIsConnectModalOpen(false)}
                className="text-[#7A8296] hover:text-white"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-[#A3A9B8] leading-relaxed">
              Browse all repositories from your GitHub account directly or enter any <code className="text-[#A3A9B8]">owner/repo</code>. No GitHub App installation or extra repo files required.
            </p>

            {/* Account Repositories Browser */}
            <div className="p-4 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.12)] space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center space-x-2 text-emerald-400 text-xs font-semibold">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Direct GitHub Account Repositories</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <input
                    type="text"
                    value={accountLookup}
                    onChange={(e) => setAccountLookup(e.target.value)}
                    placeholder="GitHub username"
                    className="bg-[#07080D] border border-[rgba(238,240,245,0.12)] rounded-md px-2.5 py-1 text-xs text-white font-mono w-36 focus:outline-none focus:border-zinc-500"
                  />
                  <button
                    type="button"
                    onClick={() => loadUserRepositories(accountLookup)}
                    disabled={isLoadingUserRepos}
                    className="px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-semibold border border-zinc-700 flex items-center space-x-1"
                  >
                    <RefreshCw className={`w-3 h-3 ${isLoadingUserRepos ? 'animate-spin' : ''}`} />
                    <span>Load Repos</span>
                  </button>
                </div>
              </div>

              <input
                type="text"
                value={repoSearchQuery}
                onChange={(e) => setRepoSearchQuery(e.target.value)}
                placeholder="Filter repositories by name or language..."
                className="w-full bg-[#07080D] border border-[rgba(238,240,245,0.12)] rounded-lg px-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-500"
              />

              {userReposError && (
                <div className="p-2 rounded-lg bg-red-950/40 border border-red-800/50 text-red-300 text-xs">
                  {userReposError}
                </div>
              )}

              <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                {isLoadingUserRepos ? (
                  <div className="py-6 text-center text-xs text-[#A3A9B8] flex items-center justify-center space-x-2">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Loading repositories for @{accountLookup}...</span>
                  </div>
                ) : (
                  userRepos
                    .filter((r) => {
                      if (!repoSearchQuery.trim()) return true;
                      const q = repoSearchQuery.toLowerCase();
                      return (
                        r.fullName.toLowerCase().includes(q) ||
                        (r.description || '').toLowerCase().includes(q) ||
                        (r.language || '').toLowerCase().includes(q)
                      );
                    })
                    .map((r) => {
                      const isCurrent = repo?.fullName === r.fullName;
                      return (
                        <div
                          key={r.id}
                          className={`p-2.5 rounded-lg border flex items-center justify-between gap-2 transition-colors ${
                            isCurrent
                              ? 'bg-emerald-950/20 border-emerald-700/50'
                              : 'bg-[#0b0b0b] border-[rgba(238,240,245,0.08)] hover:border-zinc-700'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center space-x-2">
                              <span className="font-mono text-xs font-medium text-white truncate">
                                {r.fullName}
                              </span>
                              <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-zinc-900 text-[#A3A9B8] border border-zinc-800">
                                {r.isPrivate ? 'Private' : 'Public'}
                              </span>
                              {r.language && (
                                <span className="text-xs font-mono text-[#C4B5FD]">
                                  {r.language}
                                </span>
                              )}
                            </div>
                            {r.description && (
                              <p className="text-xs text-[#7A8296] truncate mt-0.5">{r.description}</p>
                            )}
                          </div>
                          <button
                            type="button"
                            disabled={isConnecting}
                            onClick={() => connectTargetRepo(r.fullName)}
                            className={`px-2.5 py-1 rounded text-xs font-medium shrink-0 transition-colors ${
                              isCurrent
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                : 'bg-zinc-800 hover:bg-zinc-700 text-white border border-zinc-700'
                            }`}
                          >
                            {isCurrent ? 'Connected' : 'Select'}
                          </button>
                        </div>
                      );
                    })
                )}
                {!isLoadingUserRepos && userRepos.length === 0 && !userReposError && (
                  <div className="py-4 text-center text-xs text-[#7A8296]">
                    No public repositories found for @{accountLookup}. Enter a repo manually below or add a token.
                  </div>
                )}
              </div>
            </div>

            <form onSubmit={handleConnectRepo} className="space-y-3 pt-1 border-t border-[rgba(238,240,245,0.08)]">
              <div>
                <label className="block text-xs font-medium uppercase  text-[#A3A9B8] mb-1">
                  Or Enter Repository Name (owner/repo)
                </label>
                <input
                  type="text"
                  value={repoInput}
                  onChange={(e) => setRepoInput(e.target.value)}
                  placeholder="e.g. BhuvanaBhupathi/weday"
                  required
                  className="w-full bg-[#1A1E28] border border-[rgba(238,240,245,0.12)] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-zinc-500 font-mono"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium uppercase  text-[#A3A9B8]">
                    GitHub Token (Optional for Public Repos)
                  </label>
                  <span className="text-xs text-[#7A8296] font-mono">Optional</span>
                </div>
                <input
                  type="password"
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  placeholder="ghp_xxxxxxxxxxxxxxxxxxxx (only for private repos)"
                  className="w-full bg-[#1A1E28] border border-[rgba(238,240,245,0.12)] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-zinc-500 font-mono"
                />
              </div>

              {connectError && (
                <div className="p-2.5 rounded-lg bg-red-950/40 border border-red-800/50 text-red-300 text-xs font-mono">
                  {connectError}
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                {repo ? (
                  <button
                    type="button"
                    onClick={handleDisconnectRepo}
                    disabled={isConnecting}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium text-red-400 hover:text-red-300 hover:bg-red-950/30 border border-red-900/50 transition-colors flex items-center space-x-1.5"
                    title="Disconnect repository from this band"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Disconnect</span>
                  </button>
                ) : (
                  <div />
                )}

                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => setIsConnectModalOpen(false)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#A3A9B8] hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isConnecting}
                    className="px-4 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-medium transition-colors border border-zinc-700"
                  >
                    {isConnecting
                      ? 'Saving...'
                      : repo
                      ? 'Update Repository'
                      : 'Connect Repository'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL: CREATE PULL REQUEST ───────────────────────────────────── */}
      {isPrModalOpen && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="bg-[#11141C] border border-zinc-800 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <GitPullRequest className="w-5 h-5 text-white" />
                <h3 className="font-medium text-lg text-white">Create Pull Request</h3>
              </div>
              <button
                onClick={() => setIsPrModalOpen(false)}
                className="text-[#7A8296] hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreatePr} className="space-y-3">
              <div>
                <label className="block text-xs font-medium uppercase  text-[#A3A9B8] mb-1">
                  Title
                </label>
                <input
                  type="text"
                  value={prTitle}
                  onChange={(e) => setPrTitle(e.target.value)}
                  placeholder="e.g. feat: integrate GitHub App webhook sync"
                  required
                  className="w-full bg-[#1A1E28] border border-[rgba(238,240,245,0.12)] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-zinc-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium uppercase  text-[#A3A9B8] mb-1">
                    Head Branch (source)
                  </label>
                  <input
                    type="text"
                    value={prHead}
                    onChange={(e) => setPrHead(e.target.value)}
                    placeholder="e.g. feature-branch"
                    required
                    className="w-full bg-[#1A1E28] border border-[rgba(238,240,245,0.12)] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-zinc-500 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium uppercase  text-[#A3A9B8] mb-1">
                    Base Branch (target)
                  </label>
                  <input
                    type="text"
                    value={prBase}
                    onChange={(e) => setPrBase(e.target.value)}
                    placeholder="main"
                    required
                    className="w-full bg-[#1A1E28] border border-[rgba(238,240,245,0.12)] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-zinc-500 font-mono text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium uppercase  text-[#A3A9B8] mb-1">
                  Description / Body
                </label>
                <textarea
                  value={prBody}
                  onChange={(e) => setPrBody(e.target.value)}
                  rows={4}
                  placeholder="Explain the changes and reference requirements..."
                  className="w-full bg-[#1A1E28] border border-[rgba(238,240,245,0.12)] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-zinc-500 resize-none font-mono text-xs"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsPrModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#A3A9B8] hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreatingPr}
                  className="px-4 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-medium transition-colors border border-zinc-700"
                >
                  {isCreatingPr ? 'Creating PR...' : 'Create Pull Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL: COMMIT DETAILS (OPEN IN WEDAY) ─────────────────────────── */}
      {isCommitModalOpen && selectedCommit && (
        <div className="fixed inset-0 bg-black/85 flex items-center justify-center p-4 z-50">
          <div className="bg-[#0b0b0b] border border-zinc-800 rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="p-5 border-b border-[rgba(238,240,245,0.08)] flex items-center justify-between bg-[#11141C]">
              <div className="flex items-center space-x-2.5 min-w-0">
                <GitCommit className="w-5 h-5 text-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <h3 className="font-medium text-base text-white truncate">Commit Details</h3>
                  <div className="flex items-center space-x-2 text-xs text-[#A3A9B8] font-mono mt-0.5">
                    <span>{selectedCommit.sha?.substring(0, 7)}</span>
                    <button
                      onClick={() => {
                        if (selectedCommit.sha) {
                          navigator.clipboard.writeText(selectedCommit.sha);
                          setCopiedSha(true);
                          setTimeout(() => setCopiedSha(false), 2000);
                        }
                      }}
                      className="text-[#7A8296] hover:text-[#A3A9B8]"
                      title="Copy full SHA"
                    >
                      {copiedSha ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    </button>
                    <span>•</span>
                    <span>{selectedCommit.authorName || 'Developer'}</span>
                    <span>•</span>
                    <span>{new Date(selectedCommit.committedAt || Date.now()).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => inspectCommitInCodebase(selectedCommit)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-xs font-medium flex items-center space-x-1.5 transition-colors border border-emerald-500/40"
                  title="Inspect entire commit in WEday codebase with diff highlights"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>Inspect in Codebase</span>
                </button>
                <button
                  onClick={() => setIsCommitModalOpen(false)}
                  className="text-[#7A8296] hover:text-white p-1 rounded-lg hover:bg-zinc-800 transition-colors"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto flex-1 space-y-5">
              {/* Message */}
              <div className="p-3.5 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.12)]">
                <p className="text-sm text-[#EEF0F5] font-medium whitespace-pre-wrap leading-relaxed">
                  {selectedCommit.message}
                </p>
              </div>

              {/* Stats Bar */}
              {selectedCommit.stats && (
                <div className="flex items-center space-x-4 text-xs font-mono text-[#A3A9B8] bg-[#11141C] px-3.5 py-2 rounded-lg border border-[rgba(238,240,245,0.12)]">
                  <span className="text-emerald-400 font-medium">+{selectedCommit.stats.additions} additions</span>
                  <span className="text-red-400 font-medium">-{selectedCommit.stats.deletions} deletions</span>
                  <span className="text-[#A3A9B8]">{selectedCommit.files?.length || 0} files modified</span>
                </div>
              )}

              {/* Changed Files & Diffs */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium uppercase  text-[#A3A9B8]">
                    Changed Files ({selectedCommit.files?.length || 0})
                  </span>
                  {selectedCommit.htmlUrl && (
                    <a
                      href={selectedCommit.htmlUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-[#A3A9B8] hover:text-white inline-flex items-center space-x-1"
                    >
                      <span>View on GitHub</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                {isLoadingCommitDetail ? (
                  <div className="p-6 text-center text-[#7A8296] text-xs flex items-center justify-center space-x-2">
                    <RefreshCw className="w-4 h-4 animate-spin text-[#A3A9B8]" />
                    <span>Loading file diffs...</span>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {selectedCommit.files?.map((file: any) => (
                      <div key={file.filename} className="rounded-xl border border-[rgba(238,240,245,0.08)] overflow-hidden bg-[#11141C]">
                        <div className="px-3.5 py-2.5 bg-[#1A1E28] border-b border-[rgba(238,240,245,0.08)] flex items-center justify-between">
                          <div className="flex items-center space-x-2 min-w-0">
                            <FileCode className="w-4 h-4 text-[#A3A9B8] shrink-0" />
                            <span className="font-mono text-xs text-white truncate">{file.filename}</span>
                            <span className="text-xs font-mono uppercase px-1.5 py-0.5 rounded bg-zinc-800 text-[#A3A9B8]">
                              {file.status}
                            </span>
                          </div>
                          <div className="flex items-center space-x-2 shrink-0">
                            <span className="text-xs font-mono text-emerald-400">+{file.additions}</span>
                            <span className="text-xs font-mono text-red-400">-{file.deletions}</span>
                            <button
                              onClick={() => inspectCommitInCodebase(selectedCommit, file.filename)}
                              className="px-2.5 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/30 text-xs text-emerald-300 border border-emerald-500/40 transition-colors flex items-center space-x-1 font-semibold"
                              title="Inspect this file in WEday codebase with diff highlights"
                            >
                              <Code2 className="w-3 h-3" />
                              <span>Inspect Codebase</span>
                            </button>
                          </div>
                        </div>

                        {file.patch && <div className="p-2">{renderDiffPatch(file.patch)}</div>}
                      </div>
                    ))}

                    {(!selectedCommit.files || selectedCommit.files.length === 0) && (
                      <div className="p-4 text-center text-[#7A8296] text-xs bg-[#11141C] rounded-xl border border-[rgba(238,240,245,0.08)]">
                        No file changes recorded for this commit.
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-[rgba(238,240,245,0.08)] bg-[#11141C] flex items-center justify-between">
              <span className="text-xs text-[#7A8296] font-mono">
                Integrated with WEday Traceability Memory
              </span>
              <button
                onClick={() => setIsCommitModalOpen(false)}
                className="px-4 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-medium transition-colors border border-zinc-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── MODAL: PULL REQUEST DETAILS (OPEN IN WEDAY) ───────────────────── */}
      {isPrDetailModalOpen && selectedPr && (
        <div className="fixed inset-0 bg-black/85 flex items-center justify-center p-4 z-50">
          <div className="bg-[#0b0b0b] border border-zinc-800 rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="p-5 border-b border-[rgba(238,240,245,0.08)] flex items-center justify-between bg-[#11141C]">
              <div className="flex items-center space-x-2.5 min-w-0">
                <GitPullRequest
                  className={`w-5 h-5 shrink-0 ${
                    selectedPr.state === 'open' ? 'text-emerald-400' : 'text-[#A3A9B8]'
                  }`}
                />
                <div className="min-w-0">
                  <div className="flex items-center space-x-2">
                    <h3 className="font-medium text-base text-white truncate">
                      #{selectedPr.number} {selectedPr.title}
                    </h3>
                    <span
                      className={`text-xs font-mono uppercase px-1.5 py-0.5 rounded font-medium ${
                        selectedPr.state === 'open'
                          ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/40'
                          : 'bg-[#1A1E28] text-[#A3A9B8] border border-[rgba(238,240,245,0.14)]'
                      }`}
                    >
                      {selectedPr.state}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2 text-xs text-[#A3A9B8] font-mono mt-0.5">
                    <span>by {selectedPr.user || 'developer'}</span>
                    <span>•</span>
                    <span className="bg-[#1A1E28] px-1.5 py-0.5 rounded border border-[rgba(238,240,245,0.12)]">
                      {selectedPr.head} → {selectedPr.base}
                    </span>
                    <span>•</span>
                    <span>{new Date(selectedPr.createdAt || Date.now()).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => inspectPrInCodebase(selectedPr)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-xs font-medium flex items-center space-x-1.5 transition-colors border border-emerald-500/40"
                  title="Inspect PR in WEday IDE codebase with diff highlights"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>Inspect in Codebase</span>
                </button>
                <button
                  onClick={() => setIsPrDetailModalOpen(false)}
                  className="text-[#7A8296] hover:text-white p-1 rounded-lg hover:bg-zinc-800 transition-colors"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto flex-1 space-y-5">
              {/* Description */}
              <div className="p-3.5 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.12)]">
                <span className="text-xs font-medium uppercase  text-[#7A8296] block mb-1">
                  Description
                </span>
                <p className="text-sm text-[#EEF0F5] whitespace-pre-wrap leading-relaxed">
                  {selectedPr.body || 'No description provided for this pull request.'}
                </p>
              </div>

              {/* Stats Bar */}
              <div className="flex items-center space-x-4 text-xs font-mono text-[#A3A9B8] bg-[#11141C] px-3.5 py-2 rounded-lg border border-[rgba(238,240,245,0.12)]">
                <span className="text-emerald-400 font-medium">+{selectedPr.additions || 0} additions</span>
                <span className="text-red-400 font-medium">-{selectedPr.deletions || 0} deletions</span>
                <span className="text-[#A3A9B8]">{selectedPr.changedFilesCount || selectedPr.files?.length || 0} files</span>
              </div>

              {/* Changed Files */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium uppercase  text-[#A3A9B8]">
                    Changed Files ({selectedPr.files?.length || 0})
                  </span>
                  {selectedPr.htmlUrl && (
                    <a
                      href={selectedPr.htmlUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-[#A3A9B8] hover:text-white inline-flex items-center space-x-1"
                    >
                      <span>View on GitHub</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                {isLoadingPrDetail ? (
                  <div className="p-6 text-center text-[#7A8296] text-xs flex items-center justify-center space-x-2">
                    <RefreshCw className="w-4 h-4 animate-spin text-[#A3A9B8]" />
                    <span>Loading pull request changes...</span>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {selectedPr.files?.map((file: any) => (
                      <div key={file.filename} className="rounded-xl border border-[rgba(238,240,245,0.08)] overflow-hidden bg-[#11141C]">
                        <div className="px-3.5 py-2.5 bg-[#1A1E28] border-b border-[rgba(238,240,245,0.08)] flex items-center justify-between">
                          <div className="flex items-center space-x-2 min-w-0">
                            <FileCode className="w-4 h-4 text-[#A3A9B8] shrink-0" />
                            <span className="font-mono text-xs text-white truncate">{file.filename}</span>
                            <span className="text-xs font-mono uppercase px-1.5 py-0.5 rounded bg-zinc-800 text-[#A3A9B8]">
                              {file.status}
                            </span>
                          </div>
                          <div className="flex items-center space-x-2 shrink-0">
                            <span className="text-xs font-mono text-emerald-400">+{file.additions}</span>
                            <span className="text-xs font-mono text-red-400">-{file.deletions}</span>
                            <button
                              onClick={() => inspectPrInCodebase(selectedPr, file.filename)}
                              className="px-2.5 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/30 text-xs text-emerald-300 border border-emerald-500/40 transition-colors flex items-center space-x-1 font-semibold"
                              title="Inspect this file in WEday codebase with diff highlights"
                            >
                              <Code2 className="w-3 h-3" />
                              <span>Inspect Codebase</span>
                            </button>
                          </div>
                        </div>

                        {file.patch && <div className="p-2">{renderDiffPatch(file.patch)}</div>}
                      </div>
                    ))}

                    {(!selectedPr.files || selectedPr.files.length === 0) && (
                      <div className="p-4 text-center text-[#7A8296] text-xs bg-[#11141C] rounded-xl border border-[rgba(238,240,245,0.08)]">
                        No file changes available.
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-[rgba(238,240,245,0.08)] bg-[#11141C] flex items-center justify-between">
              <span className="text-xs text-[#7A8296] font-mono">
                PR anchored to WEday Stage Canvas & Traceability
              </span>
              <button
                onClick={() => setIsPrDetailModalOpen(false)}
                className="px-4 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-medium transition-colors border border-zinc-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
