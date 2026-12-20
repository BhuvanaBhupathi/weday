'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import {
  Radio,
  Target,
  FileText,
  Scale,
  GitPullRequest,
  CheckCircle2,
  Clock,
  Lock,
  Plus,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  ChevronRight,
} from 'lucide-react';
import { api } from '../../../lib/api';

type ClientTab = 'milestones' | 'requirements' | 'change_requests' | 'decisions';

export default function ClientPortalPage() {
  const params = useParams();
  const slug = params?.slug as string;

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<ClientTab>('milestones');

  // Password Protection State
  const [isPasswordProtected, setIsPasswordProtected] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [passwordError, setPasswordError] = useState('');

  // Submit Change Request Modal State
  const [isCrModalOpen, setIsCrModalOpen] = useState(false);
  const [crTitle, setCrTitle] = useState('');
  const [crDesc, setCrDesc] = useState('');
  const [crTargetReq, setCrTargetReq] = useState('');
  const [submitSuccessMsg, setSubmitSuccessMsg] = useState('');

  useEffect(() => {
    if (!slug) return;
    loadClientSnapshot();
  }, [slug]);

  async function loadClientSnapshot() {
    setLoading(true);
    try {
      const res = await api.get(`/public/client/${slug}`);
      if (res.isPasswordProtected && !res.snapshot) {
        setIsPasswordProtected(true);
        setData(res);
      } else {
        setIsPasswordProtected(false);
        setData(res);
      }
    } catch (err: any) {
      console.error('Failed to load client snapshot', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyPassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordError('');
    try {
      const res = await api.post(`/public/client/${slug}/verify-password`, {
        password: passwordInput,
      });
      setIsPasswordProtected(false);
      setData(res);
    } catch (err: any) {
      setPasswordError('Invalid password. Please verify with your project lead.');
    }
  }

  async function handleSubmitCr(e: React.FormEvent) {
    e.preventDefault();
    if (!crTitle.trim() || !crDesc.trim()) return;

    try {
      const res = await api.post(`/public/client/${slug}/change-requests`, {
        title: crTitle.trim(),
        description: crDesc.trim(),
        targetRequirementIdentifier: crTargetReq || undefined,
      });
      setSubmitSuccessMsg(
        `Change Request ${res.identifier || ''} submitted successfully! The engineering crew has been notified.`
      );
      setCrTitle('');
      setCrDesc('');
      setCrTargetReq('');
      setTimeout(() => {
        setIsCrModalOpen(false);
        setSubmitSuccessMsg('');
      }, 3000);
    } catch (err: any) {
      alert(`Submission error: ${err.message}`);
    }
  }

  if (loading) {
    return (
      <div className="h-screen w-screen bg-[#F5F6FA] flex flex-col items-center justify-center space-y-3 font-sans">
        <div className="w-10 h-10 rounded-xl bg-[#6C5CE7] flex items-center justify-center animate-pulse shadow-sm">
          <Radio className="w-5 h-5 text-white" />
        </div>
        <p className="text-xs text-[#737487] font-mono">Loading project portal...</p>
      </div>
    );
  }

  if (isPasswordProtected) {
    return (
      <div className="h-screen w-screen bg-[#F5F6FA] flex flex-col items-center justify-center p-4 font-sans">
        <div className="w-full max-w-sm p-6 rounded-2xl bg-white border border-[#E8E8F0] shadow-md space-y-4">
          <div className="w-10 h-10 rounded-xl bg-[#EEEAFE] border border-[#8B7CF6]/30 flex items-center justify-center text-[#6C5CE7]">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#191927]">{data?.bandName || 'Project'} Portal</h2>
            <p className="text-xs text-[#737487] mt-1">
              This publication snapshot is password protected.
            </p>
          </div>

          <form onSubmit={handleVerifyPassword} className="space-y-3">
            <input
              type="password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="Enter password..."
              className="w-full bg-[#F5F6FA] border border-[#E8E8F0] rounded-[9px] px-3 py-2 text-xs text-[#191927] placeholder-[#A0A1B2] focus:outline-none focus:border-[#6C5CE7]"
              required
            />
            {passwordError && (
              <p className="text-[#EF6675] text-[11px] font-medium">{passwordError}</p>
            )}
            <button
              type="submit"
              className="w-full py-2.5 rounded-[9px] bg-[#6C5CE7] hover:bg-[#5B4BDF] text-xs font-semibold text-white transition-colors"
            >
              Unlock Projection
            </button>
          </form>
        </div>
      </div>
    );
  }

  const snapshot = data?.snapshot;
  const project = snapshot?.project;
  const milestones = snapshot?.milestones || [];
  const requirements = snapshot?.requirements || [];
  const decisions = snapshot?.decisions || [];
  const changeRequests = snapshot?.changeRequests || [];

  return (
    <div className="min-h-screen bg-[#F5F6FA] text-[#191927] font-sans flex flex-col select-none">
      {/* Client Header */}
      <header className="h-16 border-b border-[#E8E8F0] bg-white/95 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-1.5 cursor-pointer">
            <span className="w-7 h-7 rounded-lg bg-[#6C5CE7] text-white flex items-center justify-center font-bold text-xs shadow-xs">
              W
            </span>
            <span className="font-bold text-lg tracking-tight text-[#191927]">WEday</span>
          </div>
          <div className="h-6 w-[1px] bg-[#E8E8F0]" />
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#EEEAFE] border border-[#8B7CF6]/30 flex items-center justify-center text-[#6C5CE7]">
              <Radio className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-sm text-[#191927] tracking-tight">
                  {project?.name || data?.bandName || 'Client Portal'}
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#2DBD85]/10 text-[#2DBD85] border border-[#2DBD85]/30 font-semibold">
                  Client Portal
                </span>
              </div>
              <p className="text-[10px] text-[#737487] font-mono">
                Snapshot v{data?.versionNumber || 1}.0 • Published by {data?.publishedBy || 'Team'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => setIsCrModalOpen(true)}
            className="px-4 py-2 rounded-[9px] bg-[#6C5CE7] hover:bg-[#5B4BDF] text-xs font-semibold text-white shadow-xs flex items-center space-x-1.5 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Request Scope Change</span>
          </button>
        </div>
      </header>

      {/* Snapshot Banner */}
      <div className="bg-white border-b border-[#E8E8F0] px-6 py-5">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-base font-bold text-[#191927]">{snapshot?.title || 'Current Projection'}</h1>
            <p className="text-xs text-[#737487] mt-0.5 max-w-2xl leading-relaxed">
              {snapshot?.summary || 'Transparent status snapshot of requirements, milestones, and scope adjustments.'}
            </p>
          </div>

          <div className="flex items-center space-x-6 text-xs font-mono">
            <div>
              <span className="text-[10px] text-[#A0A1B2] block uppercase">Milestones</span>
              <strong className="text-[#191927] text-sm">{milestones.length}</strong>
            </div>
            <div>
              <span className="text-[10px] text-[#A0A1B2] block uppercase">Requirements</span>
              <strong className="text-[#191927] text-sm">{requirements.length}</strong>
            </div>
            <div>
              <span className="text-[10px] text-[#A0A1B2] block uppercase">Scope Changes</span>
              <strong className="text-[#F3A63B] text-sm">{changeRequests.length}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Nav Tabs */}
      <div className="border-b border-[#E8E8F0] bg-white px-6 overflow-x-auto">
        <div className="max-w-6xl mx-auto flex items-center space-x-6">
          <button
            onClick={() => setActiveTab('milestones')}
            className={`py-3 text-xs font-semibold flex items-center space-x-2 border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'milestones'
                ? 'border-[#6C5CE7] text-[#6C5CE7]'
                : 'border-transparent text-[#737487] hover:text-[#191927]'
            }`}
          >
            <Target className="w-4 h-4" />
            <span>Roadmap & Milestones ({milestones.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('requirements')}
            className={`py-3 text-xs font-semibold flex items-center space-x-2 border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'requirements'
                ? 'border-[#6C5CE7] text-[#6C5CE7]'
                : 'border-transparent text-[#737487] hover:text-[#191927]'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Living Requirements ({requirements.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('change_requests')}
            className={`py-3 text-xs font-semibold flex items-center space-x-2 border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'change_requests'
                ? 'border-[#6C5CE7] text-[#6C5CE7]'
                : 'border-transparent text-[#737487] hover:text-[#191927]'
            }`}
          >
            <GitPullRequest className="w-4 h-4" />
            <span>Scope & Change Requests ({changeRequests.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('decisions')}
            className={`py-3 text-xs font-semibold flex items-center space-x-2 border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'decisions'
                ? 'border-[#6C5CE7] text-[#6C5CE7]'
                : 'border-transparent text-[#737487] hover:text-[#191927]'
            }`}
          >
            <Scale className="w-4 h-4" />
            <span>Architecture Decisions ({decisions.length})</span>
          </button>
        </div>
      </div>

      {/* Tab Content */}
      <main className="flex-1 p-6 max-w-6xl mx-auto w-full select-text">
        {/* MILESTONES TAB */}
        {activeTab === 'milestones' && (
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-[#191927]">Release Phases & Delivery Progress</h2>
            <div className="space-y-3">
              {milestones.map((m: any) => (
                <div
                  key={m.id || m.title}
                  className="p-5 rounded-2xl bg-white border border-[#E8E8F0] shadow-xs space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center space-x-2">
                        <h3 className="text-sm font-bold text-[#191927]">{m.title}</h3>
                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded-full uppercase font-semibold ${
                            m.status === 'COMPLETED'
                              ? 'bg-[#2DBD85]/10 text-[#2DBD85] border border-[#2DBD85]/30'
                              : m.status === 'IN_PROGRESS'
                              ? 'bg-[#EEEAFE] text-[#6C5CE7] border border-[#8B7CF6]/30'
                              : 'bg-[#F5F6FA] text-[#737487] border border-[#E8E8F0]'
                          }`}
                        >
                          {m.status}
                        </span>
                      </div>
                      {m.description && (
                        <p className="text-xs text-[#737487] mt-1">{m.description}</p>
                      )}
                    </div>

                    <div className="text-right">
                      <span className="text-xs font-mono font-bold text-[#2DBD85]">
                        {m.progressPercent || 0}% Complete
                      </span>
                      <div className="w-36 bg-[#F5F6FA] border border-[#E8E8F0] h-2 rounded-full overflow-hidden mt-1">
                        <div
                          className="bg-[#2DBD85] h-full transition-all duration-500"
                          style={{ width: `${m.progressPercent || 0}%` }}
                        />
                      </div>
                      <span className="text-[10px] text-[#737487] font-mono mt-1 block">
                        {m.completedTasks || 0} of {m.totalTasks || 0} tasks finished
                      </span>
                    </div>
                  </div>
                </div>
              ))}

              {milestones.length === 0 && (
                <div className="p-8 text-center text-[#737487] border border-dashed border-[#E8E8F0] bg-white rounded-2xl">
                  <Target className="w-8 h-8 mx-auto text-[#A0A1B2] mb-2" />
                  <p className="text-xs">No milestones in this snapshot.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* REQUIREMENTS TAB */}
        {activeTab === 'requirements' && (
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-[#191927]">Defined Functional Requirements</h2>
            <div className="border border-[#E8E8F0] rounded-2xl overflow-x-auto bg-white shadow-xs">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F5F6FA] border-b border-[#E8E8F0] text-[#737487] uppercase font-mono text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Identifier</th>
                    <th className="py-3 px-4">Title</th>
                    <th className="py-3 px-4">Description</th>
                    <th className="py-3 px-4">Priority</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Change State</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E8F0]">
                  {requirements.map((req: any) => (
                    <tr key={req.identifier} className="hover:bg-[#F5F6FA]/60">
                      <td className="py-3 px-4 font-mono font-bold text-[#6C5CE7]">
                        {req.identifier}
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#191927]">{req.title}</td>
                      <td className="py-3 px-4 text-[#737487] max-w-sm text-xs leading-relaxed">
                        {req.description}
                      </td>
                      <td className="py-3 px-4 font-mono text-[10px] text-[#737487] uppercase">
                        {req.priority}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                            req.status === 'APPROVED'
                              ? 'bg-[#2DBD85]/10 text-[#2DBD85] border border-[#2DBD85]/30'
                              : 'bg-[#F5F6FA] text-[#737487] border border-[#E8E8F0]'
                          }`}
                        >
                          {req.status}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                            req.changeState === 'MODIFIED'
                              ? 'bg-[#F3A63B]/10 text-[#F3A63B] border border-[#F3A63B]/30'
                              : req.changeState === 'NEW'
                              ? 'bg-[#4C91E8]/10 text-[#4C91E8] border border-[#4C91E8]/30'
                              : 'bg-[#F5F6FA] text-[#737487] border border-[#E8E8F0]'
                          }`}
                        >
                          {req.changeState || 'UNCHANGED'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* CHANGE REQUESTS TAB */}
        {activeTab === 'change_requests' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#191927]">Scope & Change Requests Log</h2>
              <button
                onClick={() => setIsCrModalOpen(true)}
                className="px-3.5 py-2 rounded-[9px] bg-[#6C5CE7] hover:bg-[#5B4BDF] text-white text-xs font-semibold flex items-center space-x-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Submit Change</span>
              </button>
            </div>

            <div className="space-y-3">
              {changeRequests.map((cr: any) => (
                <div
                  key={cr.identifier}
                  className="p-5 rounded-2xl bg-white border border-[#E8E8F0] shadow-xs space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center space-x-3">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-full bg-[#F3A63B]/10 text-[#F3A63B] border border-[#F3A63B]/30">
                        {cr.identifier}
                      </span>
                      <h3 className="text-sm font-semibold text-[#191927]">{cr.title}</h3>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#F5F6FA] text-[#737487] border border-[#E8E8F0] uppercase">
                        {cr.source}
                      </span>
                    </div>

                    <span
                      className={`text-[10px] font-mono uppercase px-2.5 py-0.5 rounded-full font-semibold ${
                        cr.status === 'APPROVED' || cr.status === 'APPLIED'
                          ? 'bg-[#2DBD85]/10 text-[#2DBD85] border border-[#2DBD85]/30'
                          : cr.status === 'PENDING'
                          ? 'bg-[#F3A63B]/10 text-[#F3A63B] border border-[#F3A63B]/30'
                          : 'bg-[#EF6675]/10 text-[#EF6675] border border-[#EF6675]/30'
                      }`}
                    >
                      {cr.status}
                    </span>
                  </div>

                  <p className="text-xs text-[#737487] leading-relaxed pl-1">{cr.description}</p>
                </div>
              ))}

              {changeRequests.length === 0 && (
                <div className="p-8 text-center text-[#737487] border border-dashed border-[#E8E8F0] bg-white rounded-2xl">
                  <GitPullRequest className="w-8 h-8 mx-auto text-[#A0A1B2] mb-2" />
                  <p className="text-xs">No change requests recorded in this snapshot.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* DECISIONS TAB */}
        {activeTab === 'decisions' && (
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-[#191927]">Accepted Architectural Decisions</h2>
            <div className="space-y-3">
              {decisions.map((dec: any) => (
                <div
                  key={dec.identifier}
                  className="p-5 rounded-2xl bg-white border border-[#E8E8F0] shadow-xs space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-full bg-[#EEEAFE] text-[#6C5CE7] border border-[#8B7CF6]/30">
                        {dec.identifier}
                      </span>
                      <h3 className="text-sm font-semibold text-[#191927]">{dec.title}</h3>
                    </div>
                    <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-[#2DBD85]/10 text-[#2DBD85] border border-[#2DBD85]/30 font-semibold">
                      ACCEPTED
                    </span>
                  </div>
                  <p className="text-xs text-[#737487] leading-relaxed pl-1">{dec.rationale}</p>
                </div>
              ))}

              {decisions.length === 0 && (
                <div className="p-8 text-center text-[#737487] border border-dashed border-[#E8E8F0] bg-white rounded-2xl">
                  <Scale className="w-8 h-8 mx-auto text-[#A0A1B2] mb-2" />
                  <p className="text-xs">No decisions documented in this snapshot.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Client Submit Change Request Modal */}
      {isCrModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#191927]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md p-6 rounded-2xl bg-white border border-[#E8E8F0] shadow-xl space-y-4">
            <div>
              <h3 className="text-sm font-bold text-[#191927]">Request Scope Modification</h3>
              <p className="text-xs text-[#737487] mt-1">
                Your request will be submitted directly to the engineering team for impact analysis and review.
              </p>
            </div>

            {submitSuccessMsg ? (
              <div className="p-4 rounded-xl bg-[#2DBD85]/10 border border-[#2DBD85]/30 text-[#2DBD85] text-xs flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{submitSuccessMsg}</span>
              </div>
            ) : (
              <form onSubmit={handleSubmitCr} className="space-y-3">
                <input
                  type="text"
                  value={crTitle}
                  onChange={(e) => setCrTitle(e.target.value)}
                  placeholder="Summary of requested change..."
                  className="w-full bg-[#F5F6FA] border border-[#E8E8F0] rounded-[9px] px-3 py-2 text-xs text-[#191927] placeholder-[#A0A1B2] focus:outline-none focus:border-[#6C5CE7]"
                  required
                />

                <textarea
                  value={crDesc}
                  onChange={(e) => setCrDesc(e.target.value)}
                  placeholder="Detailed business requirements or reason for change..."
                  rows={3}
                  className="w-full bg-[#F5F6FA] border border-[#E8E8F0] rounded-[9px] px-3 py-2 text-xs text-[#191927] placeholder-[#A0A1B2] focus:outline-none focus:border-[#6C5CE7]"
                  required
                />

                <div>
                  <label className="block text-[11px] font-semibold text-[#737487] mb-1">
                    Related Requirement (Optional)
                  </label>
                  <select
                    value={crTargetReq}
                    onChange={(e) => setCrTargetReq(e.target.value)}
                    className="w-full bg-[#F5F6FA] border border-[#E8E8F0] rounded-[9px] px-2.5 py-2 text-xs text-[#191927] focus:outline-none focus:border-[#6C5CE7] font-mono"
                  >
                    <option value="">None (New Scope)</option>
                    {requirements.map((r: any) => (
                      <option key={r.identifier} value={r.identifier}>
                        {r.identifier} - {r.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center justify-end space-x-2 pt-3 border-t border-[#E8E8F0]">
                  <button
                    type="button"
                    onClick={() => setIsCrModalOpen(false)}
                    className="px-3.5 py-2 rounded-[9px] text-xs font-medium text-[#737487] hover:text-[#191927] hover:bg-[#F5F6FA]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-[9px] bg-[#6C5CE7] hover:bg-[#5B4BDF] text-xs font-semibold text-white transition-colors"
                  >
                    Submit Request
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
