'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  FileText,
  Plus,
  ShieldCheck,
  Target,
  TrendingUp,
  X,
} from 'lucide-react';
import { useWorkspaceStore } from '../../lib/store';
import ScrollableHeader from '../ui/scrollable-header';
import { api } from '../../lib/api';

const CONCERN_STEPS = ['OPEN', 'ACKNOWLEDGED', 'IN_PROGRESS', 'RESOLVED', 'VERIFIED'];

type TabMode = 'kanban' | 'milestones' | 'coverage';

export default function TasksView() {
  const { activeBand, setActiveTab } = useWorkspaceStore();
  const [activeSubTab, setActiveSubTab] = useState<TabMode>('kanban');

  const [tasks, setTasks] = useState<any[]>([]);
  const [concerns, setConcerns] = useState<any[]>([]);
  const [milestones, setMilestones] = useState<any[]>([]);
  const [requirements, setRequirements] = useState<any[]>([]);
  const [alignment, setAlignment] = useState<any>(null);

  // Column Resizing for Concerns Drawer
  const [concernsWidth, setConcernsWidth] = useState(320);
  const isDraggingConcernsRef = useRef(false);
  const dragStartXRef = useRef(0);
  const startWidthRef = useRef(0);

  useEffect(() => {
    function handleMouseMove(e: MouseEvent) {
      if (isDraggingConcernsRef.current) {
        const delta = dragStartXRef.current - e.clientX;
        const newWidth = Math.max(220, Math.min(520, startWidthRef.current + delta));
        setConcernsWidth(newWidth);
      }
    }

    function handleMouseUp() {
      if (isDraggingConcernsRef.current) {
        isDraggingConcernsRef.current = false;
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      }
    }

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  function startConcernsResize(e: React.MouseEvent) {
    isDraggingConcernsRef.current = true;
    dragStartXRef.current = e.clientX;
    startWidthRef.current = concernsWidth;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  }

  // Modals
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskPriority, setTaskPriority] = useState('MEDIUM');
  const [taskMilestoneId, setTaskMilestoneId] = useState('');
  const [taskRequirementId, setTaskRequirementId] = useState('');

  const [isMilestoneModalOpen, setIsMilestoneModalOpen] = useState(false);
  const [milestoneTitle, setMilestoneTitle] = useState('');
  const [milestoneDesc, setMilestoneDesc] = useState('');
  const [milestoneDate, setMilestoneDate] = useState('');
  const [milestoneStatus, setMilestoneStatus] = useState('PLANNED');

  const [isConcernModalOpen, setIsConcernModalOpen] = useState(false);
  const [concernTitle, setConcernTitle] = useState('');
  const [concernPriority, setConcernPriority] = useState('HIGH');
  const [isConcernsOpen, setIsConcernsOpen] = useState(false);
  const [taskSearch, setTaskSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [taskTargetStatus, setTaskTargetStatus] = useState<string>('TODO');

  useEffect(() => {
    if (!activeBand) return;
    loadData();
  }, [activeBand]);

  async function loadData() {
    if (!activeBand) return;
    try {
      const [tasksRes, concernsRes, milestonesRes, reqsRes, alignRes] = await Promise.all([
        api.get(`/bands/${activeBand.id}/tasks`),
        api.get(`/bands/${activeBand.id}/concerns`),
        api.get(`/bands/${activeBand.id}/milestones`),
        api.get(`/bands/${activeBand.id}/requirements`),
        api.get(`/bands/${activeBand.id}/tasks/alignment`),
      ]);
      setTasks(tasksRes || []);
      setConcerns(concernsRes || []);
      setMilestones(milestonesRes || []);
      setRequirements(reqsRes || []);
      setAlignment(alignRes || null);
    } catch (err) {
      console.error('Failed to load tasks/milestones data', err);
    }
  }

  async function handleCreateTask(e: React.FormEvent) {
    e.preventDefault();
    if (!activeBand || !taskTitle.trim()) return;
    try {
      const created = await api.post(`/bands/${activeBand.id}/tasks`, {
        title: taskTitle.trim(),
        description: taskDesc.trim(),
        priority: taskPriority,
        milestoneId: taskMilestoneId || undefined,
        relatedArtifactId: taskRequirementId || undefined,
      });
      if (taskTargetStatus && taskTargetStatus !== 'TODO') {
        await api.patch(`/bands/${activeBand.id}/tasks/${created.id}`, { status: taskTargetStatus }).catch(() => undefined);
      }
      setTasks([created, ...tasks]);
      setIsTaskModalOpen(false);
      setTaskTitle('');
      setTaskDesc('');
      setTaskTargetStatus('TODO');
      loadData();
    } catch (err: any) {
      alert(`Failed to create task: ${err.message}`);
    }
  }

  async function handleTaskStatus(taskId: string, status: string) {
    if (!activeBand) return;
    try {
      const updated = await api.patch(`/bands/${activeBand.id}/tasks/${taskId}`, { status });
      setTasks(tasks.map((t) => (t.id === taskId ? updated : t)));
      loadData();
    } catch (err: any) {
      alert(`Failed to update task: ${err.message}`);
    }
  }

  async function handleApproveAiTask(taskId: string) {
    if (!activeBand) return;
    try {
      await api.post(`/intelligence/bands/${activeBand.id}/tasks/${taskId}/approve`, {});
      await loadData();
    } catch (err: any) {
      alert(`Failed to approve AI task: ${err.message}`);
    }
  }

  async function handleToggleSubtask(subtaskId: string) {
    if (!activeBand) return;
    try {
      await api.patch(`/intelligence/bands/${activeBand.id}/subtasks/${subtaskId}/toggle`, {});
      await loadData();
    } catch (err: any) {
      alert(`Failed to toggle subtask: ${err.message}`);
    }
  }

  async function handleCreateMilestone(e: React.FormEvent) {
    e.preventDefault();
    if (!activeBand || !milestoneTitle.trim()) return;
    try {
      const created = await api.post(`/bands/${activeBand.id}/milestones`, {
        title: milestoneTitle.trim(),
        description: milestoneDesc.trim(),
        status: milestoneStatus,
        targetDate: milestoneDate ? new Date(milestoneDate).toISOString() : undefined,
      });
      setMilestones([...milestones, created]);
      setIsMilestoneModalOpen(false);
      setMilestoneTitle('');
      setMilestoneDesc('');
      loadData();
    } catch (err: any) {
      alert(`Failed to create milestone: ${err.message}`);
    }
  }

  async function handleCreateConcern(e: React.FormEvent) {
    e.preventDefault();
    if (!activeBand || !concernTitle.trim()) return;
    try {
      const created = await api.post(`/bands/${activeBand.id}/concerns`, {
        title: concernTitle.trim(),
        priority: concernPriority,
      });
      setConcerns([created, ...concerns]);
      setIsConcernModalOpen(false);
      setConcernTitle('');
      loadData();
    } catch (err: any) {
      alert(`Failed to raise concern: ${err.message}`);
    }
  }

  async function handleAdvanceConcern(concernId: string, currentStatus: string) {
    if (!activeBand) return;
    const currentIdx = CONCERN_STEPS.indexOf(currentStatus);
    if (currentIdx === -1 || currentIdx >= CONCERN_STEPS.length - 1) return;
    const nextStatus = CONCERN_STEPS[currentIdx + 1];

    try {
      const updated = await api.patch(`/bands/${activeBand.id}/concerns/${concernId}`, {
        status: nextStatus,
      });
      setConcerns(concerns.map((c) => (c.id === concernId ? updated : c)));
    } catch (err: any) {
      alert(`Failed to advance concern: ${err.message}`);
    }
  }

  function openCreateTaskForRequirement(reqIdentifier: string) {
    setTaskRequirementId(reqIdentifier);
    setIsTaskModalOpen(true);
  }

  const columns = [
    { id: 'BACKLOG', label: 'Refine', dotColor: 'bg-[#8B5CF6]', headerAccent: 'border-t-[#8B5CF6]', next: 'TODO', prev: null },
    { id: 'TODO', label: 'To Do', dotColor: 'bg-[#3B82F6]', headerAccent: 'border-t-[#3B82F6]', next: 'IN_PROGRESS', prev: 'BACKLOG' },
    { id: 'IN_PROGRESS', label: 'In Progress', dotColor: 'bg-[#22D3EE]', headerAccent: 'border-t-[#22D3EE]', next: 'IN_REVIEW', prev: 'TODO' },
    { id: 'IN_REVIEW', label: 'Review', dotColor: 'bg-[#F59E0B]', headerAccent: 'border-t-[#F59E0B]', next: 'DONE', prev: 'IN_PROGRESS' },
    { id: 'DONE', label: 'Deploy', dotColor: 'bg-[#22C55E]', headerAccent: 'border-t-[#22C55E]', next: null, prev: 'IN_REVIEW' },
  ];

  const filteredTasks = tasks.filter((t) => {
    const matchesSearch =
      !taskSearch.trim() ||
      t.title?.toLowerCase().includes(taskSearch.toLowerCase()) ||
      t.description?.toLowerCase().includes(taskSearch.toLowerCase());
    const matchesPriority = priorityFilter === 'ALL' || t.priority === priorityFilter;
    return matchesSearch && matchesPriority;
  });

  return (
    <div className="flex-1 flex flex-col h-full bg-[#080912] overflow-hidden select-none">
      {/* Top Toolbar (Slide Bar + Close) */}
      <ScrollableHeader
        onClose={() => setActiveTab('overview')}
        closeLabel="Close Tasks"
      >
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-[#7A8296]" strokeWidth={1.5} />
            <span className="text-sm font-medium text-[#EEF0F5] whitespace-nowrap">Tasks</span>
          </div>

          <div className="flex items-center bg-[#11141C] p-0.5 rounded-lg border border-[rgba(238,240,245,0.1)] gap-1">
            <button
              onClick={() => setActiveSubTab('kanban')}
              className={`h-7 px-3 rounded-md text-xs font-medium whitespace-nowrap transition-colors duration-150 ${
                activeSubTab === 'kanban'
                  ? 'bg-[#1A1E28] text-[#EEF0F5]'
                  : 'text-[#A3A9B8] hover:text-[#EEF0F5]'
              }`}
            >
              Kanban
            </button>
            <button
              onClick={() => setActiveSubTab('milestones')}
              className={`h-7 px-3 rounded-md text-xs font-medium whitespace-nowrap transition-colors duration-150 tabular-nums ${
                activeSubTab === 'milestones'
                  ? 'bg-[#1A1E28] text-[#EEF0F5]'
                  : 'text-[#A3A9B8] hover:text-[#EEF0F5]'
              }`}
            >
              Milestones ({milestones.length})
            </button>
            <button
              onClick={() => setActiveSubTab('coverage')}
              className={`h-7 px-3 rounded-md text-xs font-medium whitespace-nowrap transition-colors duration-150 ${
                activeSubTab === 'coverage'
                  ? 'bg-[#1A1E28] text-[#EEF0F5]'
                  : 'text-[#A3A9B8] hover:text-[#EEF0F5]'
              }`}
            >
              Coverage matrix
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <input
            type="text"
            value={taskSearch}
            onChange={(e) => setTaskSearch(e.target.value)}
            placeholder="Search tasks..."
            className="h-7 w-40 px-2.5 rounded-lg bg-[#10121E] border border-[rgba(139,92,246,0.2)] text-xs text-white placeholder-[#64748B] outline-none focus:border-[#8B5CF6]"
          />
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="h-7 px-2 rounded-lg bg-[#10121E] border border-[rgba(139,92,246,0.2)] text-xs text-[#94A3B8] outline-none"
          >
            <option value="ALL">All Priorities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
          <button
            onClick={() => setIsMilestoneModalOpen(true)}
            className="h-7 px-2.5 rounded-lg bg-[#10121E] hover:bg-[#171B2C] text-[#F8FAFC] border border-[rgba(139,92,246,0.16)] text-xs font-medium flex items-center gap-1.5 whitespace-nowrap"
          >
            <Target className="w-3.5 h-3.5 text-[#A78BFA]" />
            <span>New milestone</span>
          </button>
          <button
            onClick={() => setIsConcernModalOpen(true)}
            className="h-7 px-2.5 rounded-lg bg-[#10121E] hover:bg-[#171B2C] text-[#F8FAFC] border border-[rgba(139,92,246,0.16)] text-xs font-medium flex items-center gap-1.5 whitespace-nowrap"
          >
            <AlertOctagon className="w-3.5 h-3.5 text-[#F59E0B]" />
            <span>Raise concern</span>
          </button>
          <button
            onClick={() => setIsConcernsOpen((v) => !v)}
            className="h-7 px-2.5 rounded-lg bg-[#10121E] hover:bg-[#171B2C] text-[#94A3B8] hover:text-white border border-[rgba(139,92,246,0.16)] text-xs font-medium whitespace-nowrap tabular-nums"
          >
            {isConcernsOpen ? 'Hide gates' : `Gates (${concerns.length})`}
          </button>
          <button
            onClick={() => {
              setTaskTargetStatus('TODO');
              setIsTaskModalOpen(true);
            }}
            className="h-7 px-3 rounded-lg bg-gradient-to-r from-[#8B5CF6] to-[#6D28D9] hover:from-[#7C3AED] hover:to-[#5B21B6] text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Task</span>
          </button>
        </div>
      </ScrollableHeader>

      {/* Alignment Metric Bar */}
      {alignment && (
        <div className="bg-[#11141C] border-b border-[rgba(238,240,245,0.08)] px-4 py-2 flex items-center justify-between text-xs shrink-0">
          <div className="flex items-center space-x-6">
            <div className="flex items-center space-x-2">
              <span className="text-[#A3A9B8]">Requirement Coverage:</span>
              <div className="w-28 bg-[#1A1E28] h-2 rounded-full overflow-hidden">
                <div
                  className="bg-emerald-500 h-full transition-colors duration-150 duration-500"
                  style={{ width: `${alignment.coveragePercentage}%` }}
                />
              </div>
              <span className="font-mono font-medium text-emerald-400">
                {alignment.coveragePercentage}%
              </span>
              <span className="text-[#7A8296] font-mono">
                ({alignment.coveredRequirementsCount}/{alignment.totalRequirements} PRD reqs)
              </span>
            </div>

            {alignment.uncoveredRequirementsCount > 0 && (
              <div className="flex items-center space-x-1.5 px-2 py-0.5 rounded bg-[#1A1E28] border border-zinc-700 text-[#A3A9B8] text-xs">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                <span>
                  {alignment.uncoveredRequirementsCount} requirements lack implementation tasks
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center space-x-4 text-xs font-mono text-[#A3A9B8]">
            <span>TODO: <strong className="text-[#EEF0F5]">{alignment.tasksByStatus?.TODO || 0}</strong></span>
            <span>IN_PROGRESS: <strong className="text-[#EEF0F5]">{alignment.tasksByStatus?.IN_PROGRESS || 0}</strong></span>
            <span>DONE: <strong className="text-emerald-400">{alignment.tasksByStatus?.DONE || 0}</strong></span>
          </div>
        </div>
      )}

      {/* AI-Recommended Backlog Tasks awaiting human approval */}
      {activeSubTab === 'kanban' && tasks.some((t) => t.isAiRecommended && !t.approvedAt) && (
        <div className="bg-[#11141C] border-b border-[rgba(238,240,245,0.08)] px-6 py-4 space-y-3 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-[#EEF0F5] flex items-center gap-2 tabular-nums">
              <ShieldCheck className="w-4 h-4 text-[#7A8296]" strokeWidth={1.5} />
              <span>
                Proposed backlog tasks awaiting approval (
                {tasks.filter((t) => t.isAiRecommended && !t.approvedAt).length})
              </span>
            </span>
            <span className="text-xs text-[#7A8296]">
              AI task recommendations remain in backlog until approved by an authorized member.
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {tasks
              .filter((t) => t.isAiRecommended && !t.approvedAt)
              .slice(0, 6)
              .map((t) => (
                <div
                  key={t.id}
                  className="p-3 rounded-lg bg-[#0B0D14] border border-[rgba(238,240,245,0.08)] flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-[#EEF0F5] truncate">{t.title}</p>
                    <p className="text-xs text-[#7A8296] font-mono truncate mt-0.5">
                      {t.category.toLowerCase().replace('_', ' ')} · {t.priority.toLowerCase()} · {t.estimatedEffort || 'TBD'}
                    </p>
                  </div>
                  <button
                    onClick={() => handleApproveAiTask(t.id)}
                    className="h-7 px-3 rounded-md bg-[#EEF0F5] hover:bg-white text-[#0B0D14] font-medium shrink-0 transition-colors duration-150"
                  >
                    Approve
                  </button>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden bg-[#080912]">
        {/* SUB-VIEW 1: 5-COLUMN OBSIDIAN KANBAN BOARD */}
        {activeSubTab === 'kanban' && (
          <div className="flex-1 flex gap-3.5 p-4 overflow-x-auto overflow-y-hidden">
            {columns.map((col) => {
              const colTasks = filteredTasks.filter((t) => t.status === col.id);
              return (
                <div
                  key={col.id}
                  className={`flex-1 min-w-[235px] flex flex-col rounded-2xl bg-[#0B0D18] border border-[rgba(139,92,246,0.14)] border-t-2 ${col.headerAccent} p-3 overflow-hidden`}
                >
                  <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-[rgba(255,255,255,0.06)]">
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${col.dotColor}`} />
                      <span className="text-xs font-semibold text-[#F8FAFC]">{col.label}</span>
                    </div>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-[#171B2C] text-[#94A3B8] tabular-nums">
                      ({colTasks.length})
                    </span>
                  </div>

                  <div className="flex-1 space-y-2.5 overflow-y-auto pr-0.5">
                    {colTasks.map((t) => {
                      const prioBadge =
                        t.priority === 'CRITICAL' || t.priority === 'HIGH'
                          ? 'bg-[#EF4444]/15 text-[#EF4444] border-[#EF4444]/30'
                          : t.priority === 'MEDIUM'
                          ? 'bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/30'
                          : 'bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/30';
                      return (
                        <div
                          key={t.id}
                          className="p-3.5 rounded-xl bg-[#10121E] border border-[rgba(139,92,246,0.14)] hover:border-[#8B5CF6]/45 transition-colors space-y-2.5 select-text"
                        >
                          <p className="text-xs font-semibold text-[#F8FAFC] leading-snug">{t.title}</p>
                          {t.description && (
                            <p className="text-[11px] text-[#94A3B8] line-clamp-2 leading-relaxed">
                              {t.description}
                            </p>
                          )}

                          {Array.isArray(t.subtasks) && t.subtasks.length > 0 && (
                            <div className="space-y-1 pt-0.5">
                              {t.subtasks.map((st: any) => (
                                <button
                                  key={st.id}
                                  type="button"
                                  onClick={() => handleToggleSubtask(st.id)}
                                  className="w-full text-left flex items-center space-x-1.5 text-[11px] text-[#94A3B8] hover:text-white"
                                >
                                  <CheckCircle2
                                    className={`w-3 h-3 shrink-0 ${
                                      st.status === 'DONE' ? 'text-[#22C55E]' : 'text-[#64748B]'
                                    }`}
                                  />
                                  <span className={st.status === 'DONE' ? 'line-through opacity-60' : ''}>
                                    {st.title}
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}

                          <div className="flex flex-wrap items-center gap-1.5">
                            {t.milestone && (
                              <span className="inline-flex items-center space-x-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#171B2C] text-[#94A3B8]">
                                <Target className="w-2.5 h-2.5 text-[#A78BFA]" />
                                <span>{t.milestone.title}</span>
                              </span>
                            )}
                            {t.relatedArtifactId && (
                              <button
                                onClick={() => setActiveTab('prd')}
                                className="inline-flex items-center space-x-1 text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#8B5CF6]/15 text-[#A78BFA] hover:bg-[#8B5CF6]/25"
                                title="Jump to Living PRD"
                              >
                                <FileText className="w-2.5 h-2.5" />
                                <span>{t.relatedArtifactId}</span>
                              </button>
                            )}
                          </div>

                          <div className="flex items-center justify-between pt-1.5 border-t border-[rgba(255,255,255,0.05)] text-[11px]">
                            <div className="flex items-center gap-1.5">
                              <span className={`font-mono px-2 py-0.5 rounded-full border text-[10px] ${prioBadge}`}>
                                {t.priority}
                              </span>
                              {t.isAiRecommended && !t.approvedAt && (
                                <button
                                  onClick={() => handleApproveAiTask(t.id)}
                                  className="px-2 py-0.5 rounded-full bg-[#8B5CF6] text-white text-[10px] font-medium hover:bg-[#7C3AED]"
                                >
                                  Approve
                                </button>
                              )}
                            </div>

                            <div className="flex items-center gap-1 select-none">
                              {t.assignee && (
                                <span
                                  title={t.assignee.displayName || t.assignee.username}
                                  className="w-5 h-5 rounded-full bg-[#8B5CF6]/25 text-[#A78BFA] text-[10px] font-semibold flex items-center justify-center uppercase mr-1"
                                >
                                  {(t.assignee.displayName || t.assignee.username || 'U')[0]}
                                </span>
                              )}
                              {col.prev && (
                                <button
                                  onClick={() => handleTaskStatus(t.id, col.prev!)}
                                  title={`Move back to ${col.prev}`}
                                  className="p-1 rounded bg-[#171B2C] hover:bg-[#232942] text-[#94A3B8] hover:text-white"
                                >
                                  <ChevronLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
                                </button>
                              )}
                              {col.next && (
                                <button
                                  onClick={() => handleTaskStatus(t.id, col.next!)}
                                  title={`Move to ${col.next}`}
                                  className="p-1 rounded bg-[#171B2C] hover:bg-[#8B5CF6] text-[#F8FAFC] hover:text-white"
                                >
                                  <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}

                    {colTasks.length === 0 && (
                      <div className="h-24 flex items-center justify-center text-xs text-[#64748B]">
                        No tasks in {col.label}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setTaskTargetStatus(col.id);
                      setIsTaskModalOpen(true);
                    }}
                    className="mt-2.5 h-8 rounded-xl border border-dashed border-[rgba(255,255,255,0.08)] hover:border-[#8B5CF6]/50 text-xs text-[#64748B] hover:text-white flex items-center justify-center gap-1 transition-colors shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Task</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* SUB-VIEW 2: MILESTONES & ROADMAP */}
        {activeSubTab === 'milestones' && (
          <div className="flex-1 p-6 overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-medium text-white flex items-center space-x-2">
                  <Target className="w-4 h-4 text-[#A3A9B8]" />
                  <span>Release Milestones & Roadmap</span>
                </h2>
                <p className="text-xs text-[#A3A9B8] mt-0.5">
                  Milestones package software planning requirements into concrete release phases.
                </p>
              </div>

              <button
                onClick={() => setIsMilestoneModalOpen(true)}
                className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-semibold flex items-center space-x-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Milestone</span>
              </button>
            </div>

            <div className="space-y-4">
              {milestones.map((m) => {
                const mTasks = tasks.filter((t) => t.milestoneId === m.id);
                const completedCount = mTasks.filter((t) => t.status === 'DONE').length;
                const percent = mTasks.length > 0 ? Math.round((completedCount / mTasks.length) * 100) : 0;

                return (
                  <div
                    key={m.id}
                    className="p-4 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.08)] space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center space-x-2">
                          <h3 className="text-sm font-medium text-white">{m.title}</h3>
                          <span className="text-xs font-mono uppercase px-2 py-0.5 rounded bg-[#1A1E28] text-[#A3A9B8] border border-[rgba(238,240,245,0.12)]">
                            {m.status}
                          </span>
                        </div>
                        {m.description && (
                          <p className="text-xs text-[#A3A9B8] mt-1 leading-relaxed">{m.description}</p>
                        )}
                      </div>

                      <div className="text-right">
                        <span className="text-xs font-medium font-mono text-emerald-400">
                          {percent}% complete
                        </span>
                        <div className="w-32 bg-[#1A1E28] h-1.5 rounded-full overflow-hidden mt-1">
                          <div
                            className="bg-emerald-500 h-full transition-colors duration-150"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                        <p className="text-xs text-[#7A8296] font-mono mt-1">
                          {completedCount} of {mTasks.length} tasks done
                        </p>
                      </div>
                    </div>

                    {/* Milestone Tasks list */}
                    <div className="border-t border-[rgba(238,240,245,0.08)] pt-3">
                      <span className="text-xs font-semibold text-[#A3A9B8] mb-2 block">
                        Assigned Tasks:
                      </span>
                      {mTasks.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {mTasks.map((t) => (
                            <div
                              key={t.id}
                              className="p-2.5 rounded-lg bg-[#1A1E28] border border-[rgba(238,240,245,0.08)] flex items-center justify-between text-xs"
                            >
                              <div className="flex items-center space-x-2 overflow-hidden">
                                <span
                                  className={`w-2 h-2 rounded-full shrink-0 ${
                                    t.status === 'DONE'
                                      ? 'bg-emerald-400'
                                      : t.status === 'IN_PROGRESS'
                                      ? 'bg-zinc-300'
                                      : 'bg-zinc-600'
                                  }`}
                                />
                                <span className="font-medium text-[#EEF0F5] truncate">{t.title}</span>
                              </div>

                              <div className="flex items-center space-x-2 shrink-0">
                                {t.relatedArtifactId && (
                                  <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-[#1A1E28] text-[#A3A9B8]">
                                    {t.relatedArtifactId}
                                  </span>
                                )}
                                <span className="text-xs text-[#A3A9B8] uppercase font-mono">
                                  {t.status}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-[#7A8296] italic">No tasks assigned to this milestone yet.</p>
                      )}
                    </div>
                  </div>
                );
              })}

              {milestones.length === 0 && (
                <div className="p-8 text-center text-[#7A8296] border border-dashed border-[rgba(238,240,245,0.12)] rounded-xl">
                  <Target className="w-8 h-8 text-[#7A8296] mx-auto mb-2" />
                  <p className="text-sm font-medium">No milestones created yet</p>
                  <p className="text-xs text-[#7A8296] mt-1">
                    Group requirements and tasks into release targets.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* SUB-VIEW 3: REQUIREMENTS COVERAGE MATRIX */}
        {activeSubTab === 'coverage' && (
          <div className="flex-1 p-6 overflow-y-auto space-y-4">
            <div>
              <h2 className="text-sm font-medium text-white flex items-center space-x-2">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                <span>Requirements Execution Coverage Matrix</span>
              </h2>
              <p className="text-xs text-[#A3A9B8] mt-0.5">
                Inspect every requirement from the Living PRD to ensure engineering tasks exist and are progressing.
              </p>
            </div>

            <div className="border border-[rgba(238,240,245,0.08)] rounded-xl overflow-hidden bg-[#11141C]">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#11141C] border-b border-[rgba(238,240,245,0.08)] text-[#A3A9B8] uppercase font-mono text-xs">
                  <tr>
                    <th className="py-2.5 px-4">Stable ID</th>
                    <th className="py-2.5 px-4">Requirement Title</th>
                    <th className="py-2.5 px-4">PRD Status</th>
                    <th className="py-2.5 px-4">Priority</th>
                    <th className="py-2.5 px-4">Execution Status</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[rgba(238,240,245,0.06)]">
                  {requirements.map((req) => {
                    const linkedTasks = tasks.filter(
                      (t) =>
                        t.relatedArtifactId === req.identifier ||
                        t.relatedArtifactId === req.id,
                    );
                    const isCovered = linkedTasks.length > 0;
                    const doneTasks = linkedTasks.filter((t) => t.status === 'DONE').length;

                    return (
                      <tr key={req.id} className="hover:bg-[#1A1E28] transition-colors">
                        <td className="py-3 px-4 font-mono font-medium text-[#EEF0F5]">
                          {req.identifier}
                        </td>
                        <td className="py-3 px-4 font-medium text-[#EEF0F5]">{req.title}</td>
                        <td className="py-3 px-4">
                          <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#1A1E28] text-[#A3A9B8] border border-[rgba(238,240,245,0.12)]">
                            {req.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-[#A3A9B8] uppercase">
                          {req.priority}
                        </td>
                        <td className="py-3 px-4">
                          {isCovered ? (
                            <div className="flex items-center space-x-2">
                              <span className="text-emerald-400 font-semibold text-xs">
                                {doneTasks}/{linkedTasks.length} tasks done
                              </span>
                              <div className="w-16 bg-[#1A1E28] h-1 rounded-full overflow-hidden">
                                <div
                                  className="bg-emerald-500 h-full"
                                  style={{
                                    width: `${Math.round((doneTasks / linkedTasks.length) * 100)}%`,
                                  }}
                                />
                              </div>
                            </div>
                          ) : (
                            <span className="inline-flex items-center space-x-1 text-[#A3A9B8] font-semibold text-xs">
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                              <span>No tasks assigned</span>
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => openCreateTaskForRequirement(req.identifier)}
                            className="px-2.5 py-1 rounded bg-[#1A1E28] hover:bg-[#232836] text-[#EEF0F5] border border-[rgba(238,240,245,0.12)] font-medium text-xs transition-colors"
                          >
                            + Link Task
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Drag Resizer Handle + Concerns Quality Gate Drawer */}
        {isConcernsOpen && (
          <>
            <div
              onMouseDown={startConcernsResize}
              className="w-1 bg-[rgba(238,240,245,0.08)] hover:bg-[#3B82F6]/60 cursor-col-resize active:bg-[#3B82F6] transition-colors shrink-0 z-10"
              title="Drag to resize concerns"
            />

            <div
              style={{ width: `${concernsWidth}px` }}
              className="bg-[#07080D] border-l border-[rgba(238,240,245,0.08)] flex flex-col shrink-0 p-4 space-y-3 overflow-y-auto select-none"
            >
              <div className="flex items-center justify-between pb-2 border-b border-[rgba(238,240,245,0.08)]">
                <span className="text-xs font-medium text-[#EEF0F5] flex items-center gap-1.5 tabular-nums">
                  <AlertOctagon className="w-3.5 h-3.5 text-[#7A8296]" />
                  <span>Quality gates ({concerns.length})</span>
                </span>
                <button
                  onClick={() => setIsConcernsOpen(false)}
                  title="Close quality gates drawer"
                  aria-label="Close quality gates drawer"
                  className="p-1 rounded text-[#7A8296] hover:text-white hover:bg-[#1A1E28]"
                >
                  <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
              </div>

          <p className="text-xs text-[#A3A9B8] leading-relaxed">
            Strict lifecycle progression: OPEN → ACKNOWLEDGED → IN_PROGRESS → RESOLVED → VERIFIED.
          </p>

          <div className="space-y-3">
            {concerns.map((c) => {
              const currentStepIdx = CONCERN_STEPS.indexOf(c.status);
              const isVerified = c.status === 'VERIFIED';
              return (
                <div
                  key={c.id}
                  className="p-3.5 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.12)] shadow-sm space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-[#EEF0F5]">{c.title}</span>
                    <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-[#1A1E28] text-[#A3A9B8] border border-[rgba(238,240,245,0.12)]">
                      {c.priority}
                    </span>
                  </div>

                  {/* Step Tracker */}
                  <div className="flex items-center justify-between text-xs font-mono text-[#7A8296] py-1">
                    {CONCERN_STEPS.map((step, idx) => (
                      <span
                        key={step}
                        className={`font-semibold ${
                          idx <= currentStepIdx ? 'text-[#EEF0F5]' : 'text-[#7A8296]'
                        }`}
                      >
                        {step.substring(0, 3)}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-[#A3A9B8] font-mono">{c.status}</span>
                    {!isVerified && (
                      <button
                        onClick={() => handleAdvanceConcern(c.id, c.status)}
                        className="px-2.5 py-1 rounded bg-[#1A1E28] hover:bg-[#232836] border border-[rgba(238,240,245,0.12)] text-[#EEF0F5] text-xs font-medium flex items-center space-x-1 transition-colors"
                      >
                        <span>Advance</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                    {isVerified && (
                      <span className="flex items-center space-x-1 text-xs font-medium text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Verified</span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}

            {concerns.length === 0 && (
              <div className="h-40 flex flex-col items-center justify-center text-center text-[#7A8296]">
                <ShieldCheck className="w-8 h-8 text-[#7A8296] mb-1" />
                <p className="text-xs">No active concerns</p>
              </div>
            )}
          </div>
        </div>
          </>
        )}
      </div>

      {/* Create Task Modal */}
      {isTaskModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#11141C] border border-[rgba(238,240,245,0.12)] w-full max-w-md p-5 rounded-xl shadow-2xl">
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-sm font-medium text-white">Create task</h3>
              <button
                onClick={() => setIsTaskModalOpen(false)}
                className="p-1 rounded text-[#7A8296] hover:text-white"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#A3A9B8] mb-3">
              Link this task directly to a PRD requirement and target milestone.
            </p>
            <form onSubmit={handleCreateTask} className="space-y-3 mt-3">
              <input
                type="text"
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="Task title (e.g. Implement OAuth JWT strategy)..."
                className="w-full bg-[#1A1E28] border border-[rgba(238,240,245,0.12)] rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-400"
                required
              />

              <textarea
                value={taskDesc}
                onChange={(e) => setTaskDesc(e.target.value)}
                placeholder="Description / acceptance criteria..."
                rows={2}
                className="w-full bg-[#1A1E28] border border-[rgba(238,240,245,0.12)] rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-400"
              />

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#A3A9B8] mb-1">
                    Priority
                  </label>
                  <select
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(e.target.value)}
                    className="w-full bg-[#1A1E28] border border-[rgba(238,240,245,0.12)] rounded-lg px-2.5 py-1.5 text-sm text-white focus:outline-none focus:border-zinc-400"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="CRITICAL">Critical</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#A3A9B8] mb-1">
                    Target Milestone
                  </label>
                  <select
                    value={taskMilestoneId}
                    onChange={(e) => setTaskMilestoneId(e.target.value)}
                    className="w-full bg-[#1A1E28] border border-[rgba(238,240,245,0.12)] rounded-lg px-2.5 py-1.5 text-sm text-white focus:outline-none focus:border-zinc-400"
                  >
                    <option value="">None</option>
                    {milestones.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#A3A9B8] mb-1">
                  Link to Requirement (Living PRD)
                </label>
                <select
                  value={taskRequirementId}
                  onChange={(e) => setTaskRequirementId(e.target.value)}
                  className="w-full bg-[#1A1E28] border border-[rgba(238,240,245,0.12)] rounded-lg px-2.5 py-1.5 text-sm text-white focus:outline-none focus:border-zinc-400 font-mono"
                >
                  <option value="">None (Unlinked)</option>
                  {requirements.map((r) => (
                    <option key={r.id} value={r.identifier}>
                      {r.identifier} - {r.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-[rgba(238,240,245,0.08)]">
                <button
                  type="button"
                  onClick={() => setIsTaskModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg text-xs text-[#A3A9B8] hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-white transition-colors"
                >
                  Create Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Milestone Modal */}
      {isMilestoneModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#11141C] border border-[rgba(238,240,245,0.12)] w-full max-w-md p-5 rounded-xl shadow-2xl">
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-sm font-medium text-white">Create release milestone</h3>
              <button onClick={() => setIsMilestoneModalOpen(false)} className="p-1 rounded text-[#7A8296] hover:text-white" aria-label="Close">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#A3A9B8] mb-3">
              Define a roadmap target to bundle requirements and execution tasks.
            </p>
            <form onSubmit={handleCreateMilestone} className="space-y-3">
              <input
                type="text"
                value={milestoneTitle}
                onChange={(e) => setMilestoneTitle(e.target.value)}
                placeholder="e.g. Sprint 2 - Realtime Engine"
                className="w-full bg-[#1A1E28] border border-[rgba(238,240,245,0.12)] rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-400"
                required
              />

              <textarea
                value={milestoneDesc}
                onChange={(e) => setMilestoneDesc(e.target.value)}
                placeholder="Scope and release targets..."
                rows={2}
                className="w-full bg-[#1A1E28] border border-[rgba(238,240,245,0.12)] rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-400"
              />

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#A3A9B8] mb-1">
                    Status
                  </label>
                  <select
                    value={milestoneStatus}
                    onChange={(e) => setMilestoneStatus(e.target.value)}
                    className="w-full bg-[#1A1E28] border border-[rgba(238,240,245,0.12)] rounded-lg px-2.5 py-1.5 text-sm text-white focus:outline-none focus:border-zinc-400"
                  >
                    <option value="PLANNED">Planned</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="DELAYED">Delayed</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#A3A9B8] mb-1">
                    Target Date
                  </label>
                  <input
                    type="date"
                    value={milestoneDate}
                    onChange={(e) => setMilestoneDate(e.target.value)}
                    className="w-full bg-[#1A1E28] border border-[rgba(238,240,245,0.12)] rounded-lg px-2.5 py-1.5 text-sm text-white focus:outline-none focus:border-zinc-400"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-[rgba(238,240,245,0.08)]">
                <button
                  type="button"
                  onClick={() => setIsMilestoneModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg text-xs text-[#A3A9B8] hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-white transition-colors"
                >
                  Create Milestone
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Concern Modal */}
      {isConcernModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#11141C] border border-[rgba(238,240,245,0.12)] w-full max-w-sm p-5 rounded-xl shadow-2xl">
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-sm font-medium text-white">Raise quality concern</h3>
              <button onClick={() => setIsConcernModalOpen(false)} className="p-1 rounded text-[#7A8296] hover:text-white" aria-label="Close">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#A3A9B8] mb-3">
              Concerns prevent merge until explicitly resolved and verified.
            </p>
            <form onSubmit={handleCreateConcern} className="space-y-3">
              <input
                type="text"
                value={concernTitle}
                onChange={(e) => setConcernTitle(e.target.value)}
                placeholder="e.g. Ensure transaction pooling does not hold advisory locks"
                className="w-full bg-[#1A1E28] border border-[rgba(238,240,245,0.12)] rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-400"
                required
              />
              <div>
                <label className="block text-xs font-semibold text-[#A3A9B8] mb-1">Priority</label>
                <select
                  value={concernPriority}
                  onChange={(e) => setConcernPriority(e.target.value)}
                  className="w-full bg-[#1A1E28] border border-[rgba(238,240,245,0.12)] rounded-lg px-2.5 py-1.5 text-sm text-white focus:outline-none focus:border-zinc-400"
                >
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="CRITICAL">Critical</option>
                </select>
              </div>
              <div className="flex items-center justify-end space-x-2 pt-2 border-t border-[rgba(238,240,245,0.08)]">
                <button
                  type="button"
                  onClick={() => setIsConcernModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg text-xs text-[#A3A9B8] hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-white transition-colors"
                >
                  Raise Concern
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
