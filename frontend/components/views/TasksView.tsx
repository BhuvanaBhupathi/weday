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
  Plus,
  ShieldCheck,
  Target,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import { useWorkspaceStore } from '../../lib/store';
import ScrollableHeader from '../ui/scrollable-header';
import { api } from '../../lib/api';
import {
  ConfirmationDialog,
  DetailDrawer,
  PrimaryButton,
  SecondaryButton,
  StatusBadge,
  TaskCard,
} from '../design-system';

const CONCERN_STEPS = ['OPEN', 'ACKNOWLEDGED', 'IN_PROGRESS', 'RESOLVED', 'VERIFIED'];

type TabMode = 'kanban' | 'milestones' | 'coverage';

const PRIORITY_RANK: Record<string, number> = {
  CRITICAL: 0,
  HIGH: 1,
  MEDIUM: 2,
  LOW: 3,
};

export default function TasksView() {
  const { activeBand, setActiveTab } = useWorkspaceStore();
  const [activeSubTab, setActiveSubTab] = useState<TabMode>('kanban');

  const [tasks, setTasks] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [concerns, setConcerns] = useState<any[]>([]);
  const [milestones, setMilestones] = useState<any[]>([]);
  const [requirements, setRequirements] = useState<any[]>([]);
  const [alignment, setAlignment] = useState<any>(null);

  // Drag-and-drop state
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);

  // Task Detail Drawer + Delete Confirm
  const [selectedTask, setSelectedTask] = useState<any | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editStatus, setEditStatus] = useState('TODO');
  const [editPriority, setEditPriority] = useState('MEDIUM');
  const [editAssigneeId, setEditAssigneeId] = useState('');
  const [editDueDate, setEditDueDate] = useState('');
  const [savingTask, setSavingTask] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [deletingTask, setDeletingTask] = useState(false);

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
  const [taskAssigneeId, setTaskAssigneeId] = useState('');
  const [taskTargetStatus, setTaskTargetStatus] = useState<string>('TODO');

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
  const [sortBy, setSortBy] = useState<'DEFAULT' | 'PRIORITY' | 'TITLE'>('DEFAULT');

  useEffect(() => {
    if (!activeBand) return;
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeBand?.id]);

  async function loadData() {
    if (!activeBand) return;
    try {
      const [tasksRes, concernsRes, milestonesRes, reqsRes, alignRes, membersRes] =
        await Promise.all([
          api.get(`/bands/${activeBand.id}/tasks`),
          api.get(`/bands/${activeBand.id}/concerns`),
          api.get(`/bands/${activeBand.id}/milestones`),
          api.get(`/bands/${activeBand.id}/requirements`),
          api.get(`/bands/${activeBand.id}/tasks/alignment`),
          api.get(`/bands/${activeBand.id}/members`).catch(() => []),
        ]);
      setTasks(tasksRes || []);
      setConcerns(concernsRes || []);
      setMilestones(milestonesRes || []);
      setRequirements(reqsRes || []);
      setAlignment(alignRes || null);
      setMembers(Array.isArray(membersRes) ? membersRes.map((m: any) => m.user || m) : []);
    } catch (err) {
      console.error('Failed to load tasks/milestones data', err);
    }
  }

  function openTaskDrawer(t: any) {
    setSelectedTask(t);
    setEditTitle(t.title || '');
    setEditDesc(t.description || '');
    setEditStatus(t.status || 'TODO');
    setEditPriority(t.priority || 'MEDIUM');
    setEditAssigneeId(t.assigneeId || t.assignee?.id || '');
    setEditDueDate(t.dueDate ? String(t.dueDate).slice(0, 10) : '');
  }

  async function handleSaveTaskEdits(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedTask || !editTitle.trim()) return;
    setSavingTask(true);
    try {
      await api.patch(`/tasks/${selectedTask.id}`, {
        title: editTitle.trim(),
        description: editDesc.trim() || undefined,
        status: editStatus,
        priority: editPriority,
        assigneeId: editAssigneeId || undefined,
        dueDate: editDueDate ? new Date(editDueDate).toISOString() : undefined,
      });
      setSelectedTask(null);
      await loadData();
    } catch (err: any) {
      alert(`Failed to save task: ${err.message}`);
    } finally {
      setSavingTask(false);
    }
  }

  async function handleDeleteTask() {
    if (!deleteTarget) return;
    setDeletingTask(true);
    try {
      await api.delete(`/tasks/${deleteTarget.id}`);
      if (selectedTask?.id === deleteTarget.id) setSelectedTask(null);
      setDeleteTarget(null);
      await loadData();
    } catch (err: any) {
      alert(`Failed to delete task: ${err.message}`);
    } finally {
      setDeletingTask(false);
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
        assigneeId: taskAssigneeId || undefined,
      });
      if (taskTargetStatus && taskTargetStatus !== 'TODO') {
        await api.patch(`/tasks/${created.id}`, { status: taskTargetStatus }).catch(() => undefined);
      }
      setIsTaskModalOpen(false);
      setTaskTitle('');
      setTaskDesc('');
      setTaskAssigneeId('');
      setTaskTargetStatus('TODO');
      await loadData();
    } catch (err: any) {
      alert(`Failed to create task: ${err.message}`);
    }
  }

  async function handleTaskStatus(taskId: string, status: string) {
    try {
      const updated = await api.patch(`/tasks/${taskId}`, { status });
      setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, ...updated, status } : t)));
      await loadData();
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

  async function handleCreateMilestone(e: React.FormEvent) {
    e.preventDefault();
    if (!activeBand || !milestoneTitle.trim()) return;
    try {
      await api.post(`/bands/${activeBand.id}/milestones`, {
        title: milestoneTitle.trim(),
        description: milestoneDesc.trim(),
        status: milestoneStatus,
        targetDate: milestoneDate ? new Date(milestoneDate).toISOString() : undefined,
      });
      setIsMilestoneModalOpen(false);
      setMilestoneTitle('');
      setMilestoneDesc('');
      await loadData();
    } catch (err: any) {
      alert(`Failed to create milestone: ${err.message}`);
    }
  }

  async function handleCreateConcern(e: React.FormEvent) {
    e.preventDefault();
    if (!activeBand || !concernTitle.trim()) return;
    try {
      await api.post(`/bands/${activeBand.id}/concerns`, {
        title: concernTitle.trim(),
        priority: concernPriority,
      });
      setIsConcernModalOpen(false);
      setConcernTitle('');
      await loadData();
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
      const updated = await api.patch(`/bands/${activeBand.id}/concerns/${concernId}/status`, {
        status: nextStatus,
      });
      setConcerns((prev) => prev.map((c) => (c.id === concernId ? updated : c)));
    } catch (err: any) {
      alert(`Failed to advance concern: ${err.message}`);
    }
  }

  function openCreateTaskForRequirement(reqIdentifier: string) {
    setTaskRequirementId(reqIdentifier);
    setIsTaskModalOpen(true);
  }

  const columns = [
    { id: 'BACKLOG', label: 'Refine', colBg: 'bg-[#F1F5F9] border-[#E8E8F0]', dotColor: 'bg-[#6C5CE7]', next: 'TODO', prev: null },
    { id: 'TODO', label: 'To Do', colBg: 'bg-[#EFF6FF] border-[#DBEAFE]', dotColor: 'bg-[#4C91E8]', next: 'IN_PROGRESS', prev: 'BACKLOG' },
    { id: 'IN_PROGRESS', label: 'In Progress', colBg: 'bg-[#F4F1FF] border-[#EEEAFE]', dotColor: 'bg-[#6C5CE7]', next: 'IN_REVIEW', prev: 'TODO' },
    { id: 'IN_REVIEW', label: 'Review', colBg: 'bg-[#FFFBEB] border-[#FDE68A]', dotColor: 'bg-[#F3A63B]', next: 'DONE', prev: 'IN_PROGRESS' },
    { id: 'DONE', label: 'Deploy', colBg: 'bg-[#ECFDF5] border-[#D1FAE5]', dotColor: 'bg-[#2DBD85]', next: null, prev: 'IN_REVIEW' },
  ];

  const filteredTasks = tasks
    .filter((t) => {
      const matchesSearch =
        !taskSearch.trim() ||
        t.title?.toLowerCase().includes(taskSearch.toLowerCase()) ||
        t.description?.toLowerCase().includes(taskSearch.toLowerCase());
      const matchesPriority = priorityFilter === 'ALL' || t.priority === priorityFilter;
      return matchesSearch && matchesPriority;
    })
    .sort((a, b) => {
      if (sortBy === 'PRIORITY') {
        return (PRIORITY_RANK[a.priority] ?? 9) - (PRIORITY_RANK[b.priority] ?? 9);
      }
      if (sortBy === 'TITLE') {
        return String(a.title || '').localeCompare(String(b.title || ''));
      }
      return 0;
    });

  return (
    <div className="flex-1 flex flex-col h-full bg-[#F5F6FA] text-[#191927] overflow-hidden select-none">
      {/* Top Toolbar (Slide Bar + Close) */}
      <ScrollableHeader onClose={() => setActiveTab('overview')} closeLabel="Close Tasks">
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-[#6C5CE7]" strokeWidth={1.5} />
            <span className="text-sm font-semibold text-[#191927] whitespace-nowrap">Task Board</span>
          </div>

          <div className="flex items-center bg-[#F5F6FA] p-0.5 rounded-[10px] border border-[#E8E8F0] gap-1">
            <button
              onClick={() => setActiveSubTab('kanban')}
              className={`h-7 px-3 rounded-[8px] text-xs font-medium whitespace-nowrap transition-colors ${
                activeSubTab === 'kanban'
                  ? 'bg-[#EEEAFE] text-[#6C5CE7] font-semibold'
                  : 'text-[#737487] hover:text-[#191927]'
              }`}
            >
              Kanban
            </button>
            <button
              onClick={() => setActiveSubTab('milestones')}
              className={`h-7 px-3 rounded-[8px] text-xs font-medium whitespace-nowrap transition-colors tabular-nums ${
                activeSubTab === 'milestones'
                  ? 'bg-[#EEEAFE] text-[#6C5CE7] font-semibold'
                  : 'text-[#737487] hover:text-[#191927]'
              }`}
            >
              Milestones ({milestones.length})
            </button>
            <button
              onClick={() => setActiveSubTab('coverage')}
              className={`h-7 px-3 rounded-[8px] text-xs font-medium whitespace-nowrap transition-colors ${
                activeSubTab === 'coverage'
                  ? 'bg-[#EEEAFE] text-[#6C5CE7] font-semibold'
                  : 'text-[#737487] hover:text-[#191927]'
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
            className="h-8 w-40 px-3 rounded-[9px] bg-[#F5F6FA] border border-[#E8E8F0] text-xs text-[#191927] placeholder-[#A0A1B2] outline-none focus:border-[#6C5CE7]"
          />
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label="Filter tasks by priority"
            className="h-8 px-2.5 rounded-[9px] bg-[#F5F6FA] border border-[#E8E8F0] text-xs text-[#737487] outline-none"
          >
            <option value="ALL">All Priorities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            aria-label="Sort tasks"
            className="h-8 px-2.5 rounded-[9px] bg-[#F5F6FA] border border-[#E8E8F0] text-xs text-[#737487] outline-none"
          >
            <option value="DEFAULT">Order: Default</option>
            <option value="PRIORITY">Sort: Priority</option>
            <option value="TITLE">Sort: Title</option>
          </select>
          <SecondaryButton size="sm" onClick={() => setIsMilestoneModalOpen(true)}>
            <Target className="w-3.5 h-3.5 text-[#6C5CE7]" />
            <span>New milestone</span>
          </SecondaryButton>
          <SecondaryButton size="sm" onClick={() => setIsConcernModalOpen(true)}>
            <AlertOctagon className="w-3.5 h-3.5 text-[#F3A63B]" />
            <span>Raise concern</span>
          </SecondaryButton>
          <SecondaryButton size="sm" onClick={() => setIsConcernsOpen((v) => !v)}>
            {isConcernsOpen ? 'Hide gates' : `Gates (${concerns.length})`}
          </SecondaryButton>
          <PrimaryButton
            size="sm"
            onClick={() => {
              setTaskTargetStatus('TODO');
              setIsTaskModalOpen(true);
            }}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Task</span>
          </PrimaryButton>
        </div>
      </ScrollableHeader>

      {/* Alignment Metric Bar */}
      {alignment && (
        <div className="bg-white border-b border-[#E8E8F0] px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center space-x-2">
              <span className="text-[#737487] font-medium">Requirement Coverage:</span>
              <div className="w-28 bg-[#F5F6FA] h-2 rounded-full overflow-hidden border border-[#E8E8F0]">
                <div
                  className="bg-[#2DBD85] h-full transition-all duration-500"
                  style={{ width: `${alignment.coveragePercentage}%` }}
                />
              </div>
              <span className="font-mono font-semibold text-[#2DBD85]">
                {alignment.coveragePercentage}%
              </span>
              <span className="text-[#737487] font-mono">
                ({alignment.coveredRequirementsCount}/{alignment.totalRequirements} PRD reqs)
              </span>
            </div>

            {alignment.uncoveredRequirementsCount > 0 && (
              <div className="flex items-center space-x-1.5 px-2.5 py-0.5 rounded-[8px] bg-[#FEF3C7] border border-[#FDE68A] text-[#B45309] text-xs">
                <AlertTriangle className="w-3.5 h-3.5 text-[#F3A63B]" />
                <span>
                  {alignment.uncoveredRequirementsCount} requirements lack implementation tasks
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center space-x-4 text-xs font-mono text-[#737487]">
            <span>TODO: <strong className="text-[#191927]">{alignment.tasksByStatus?.TODO || 0}</strong></span>
            <span>IN_PROGRESS: <strong className="text-[#6C5CE7]">{alignment.tasksByStatus?.IN_PROGRESS || 0}</strong></span>
            <span>DONE: <strong className="text-[#2DBD85]">{alignment.tasksByStatus?.DONE || 0}</strong></span>
          </div>
        </div>
      )}

      {/* AI-Recommended Backlog Tasks awaiting human approval */}
      {activeSubTab === 'kanban' && tasks.some((t) => t.isAiRecommended && !t.approvedAt) && (
        <div className="bg-[#F4F1FF] border-b border-[#E8E8F0] px-6 py-4 space-y-3 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#191927] flex items-center gap-2 tabular-nums">
              <ShieldCheck className="w-4 h-4 text-[#6C5CE7]" strokeWidth={1.5} />
              <span>
                Proposed backlog tasks awaiting approval (
                {tasks.filter((t) => t.isAiRecommended && !t.approvedAt).length})
              </span>
            </span>
            <span className="text-xs text-[#737487]">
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
                  className="p-3 rounded-[12px] bg-white border border-[#E8E8F0] flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-[#191927] truncate">{t.title}</p>
                    <p className="text-xs text-[#737487] font-mono truncate mt-0.5">
                      {t.category?.toLowerCase().replace('_', ' ')} · {t.priority?.toLowerCase()} · {t.estimatedEffort || 'TBD'}
                    </p>
                  </div>
                  <PrimaryButton size="sm" onClick={() => handleApproveAiTask(t.id)}>
                    Approve
                  </PrimaryButton>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden bg-[#F5F6FA]">
        {/* SUB-VIEW 1: DRAG-AND-DROP CLOUD-LAVENDER PASTEL KANBAN */}
        {activeSubTab === 'kanban' && (
          <div className="flex-1 flex gap-3.5 p-4 overflow-x-auto overflow-y-hidden">
            {columns.map((col) => {
              const colTasks = filteredTasks.filter((t) => t.status === col.id);
              const isDropTarget = dragOverCol === col.id;
              return (
                <div
                  key={col.id}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragOverCol !== col.id) setDragOverCol(col.id);
                  }}
                  onDragLeave={() => {
                    if (dragOverCol === col.id) setDragOverCol(null);
                  }}
                  onDrop={async (e) => {
                    e.preventDefault();
                    const droppedId = e.dataTransfer.getData('text/plain') || dragTaskId;
                    setDragOverCol(null);
                    setDragTaskId(null);
                    if (droppedId) await handleTaskStatus(droppedId, col.id);
                  }}
                  className={`flex-1 min-w-[235px] flex flex-col rounded-[16px] border p-3 overflow-hidden transition-all ${col.colBg} ${
                    isDropTarget ? 'ring-2 ring-[#6C5CE7]' : ''
                  }`}
                >
                  <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-[rgba(25,25,39,0.06)]">
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${col.dotColor}`} />
                      <span className="text-xs font-semibold text-[#191927]">{col.label}</span>
                    </div>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-white text-[#737487] border border-[#E8E8F0] tabular-nums">
                      {colTasks.length}
                    </span>
                  </div>

                  <div className="flex-1 space-y-2.5 overflow-y-auto pr-0.5">
                    {colTasks.map((t) => (
                      <TaskCard
                        key={t.id}
                        title={t.title}
                        description={t.description}
                        priority={t.priority}
                        assignee={t.assignee}
                        dueDate={t.dueDate}
                        requirementId={t.relatedArtifactId}
                        isAiRecommended={t.isAiRecommended}
                        approvedAt={t.approvedAt}
                        onClick={() => openTaskDrawer(t)}
                        onDragStart={(e) => {
                          setDragTaskId(t.id);
                          e.dataTransfer.setData('text/plain', t.id);
                        }}
                        footerRight={
                          <div className="flex items-center gap-1">
                            {col.prev && (
                              <button
                                type="button"
                                onClick={() => handleTaskStatus(t.id, col.prev!)}
                                title={`Move back to ${col.prev}`}
                                className="p-1 rounded bg-[#F5F6FA] hover:bg-[#E8E8F0] text-[#737487]"
                              >
                                <ChevronLeft className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {col.next && (
                              <button
                                type="button"
                                onClick={() => handleTaskStatus(t.id, col.next!)}
                                title={`Move to ${col.next}`}
                                className="p-1 rounded bg-[#F5F6FA] hover:bg-[#6C5CE7] text-[#191927] hover:text-white"
                              >
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        }
                      />
                    ))}

                    {colTasks.length === 0 && (
                      <div className="h-24 flex items-center justify-center text-xs text-[#737487]">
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
                    className="mt-2.5 h-8 rounded-[10px] bg-white/80 hover:bg-white border border-dashed border-[#E8E8F0] text-xs font-medium text-[#737487] hover:text-[#6C5CE7] flex items-center justify-center gap-1 transition-colors shrink-0"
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
                <h2 className="text-sm font-semibold text-[#191927] flex items-center space-x-2">
                  <Target className="w-4 h-4 text-[#6C5CE7]" />
                  <span>Release Milestones &amp; Roadmap</span>
                </h2>
                <p className="text-xs text-[#737487] mt-0.5">
                  Milestones package software planning requirements into concrete release phases.
                </p>
              </div>
              <PrimaryButton size="sm" onClick={() => setIsMilestoneModalOpen(true)}>
                <Plus className="w-3.5 h-3.5" />
                <span>Add Milestone</span>
              </PrimaryButton>
            </div>

            <div className="space-y-4">
              {milestones.map((m) => {
                const mTasks = tasks.filter((t) => t.milestoneId === m.id);
                const completedCount = mTasks.filter((t) => t.status === 'DONE').length;
                const percent = mTasks.length > 0 ? Math.round((completedCount / mTasks.length) * 100) : 0;

                return (
                  <div
                    key={m.id}
                    className="p-5 rounded-[16px] bg-white border border-[#E8E8F0] space-y-3 shadow-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center space-x-2">
                          <h3 className="text-sm font-semibold text-[#191927]">{m.title}</h3>
                          <StatusBadge status={m.status} />
                        </div>
                        {m.description && (
                          <p className="text-xs text-[#737487] mt-1 leading-relaxed">{m.description}</p>
                        )}
                      </div>

                      <div className="text-right">
                        <span className="text-xs font-semibold font-mono text-[#2DBD85]">
                          {percent}% complete
                        </span>
                        <div className="w-32 bg-[#F5F6FA] h-1.5 rounded-full overflow-hidden mt-1 border border-[#E8E8F0]">
                          <div className="bg-[#2DBD85] h-full" style={{ width: `${percent}%` }} />
                        </div>
                        <p className="text-xs text-[#737487] font-mono mt-1">
                          {completedCount} of {mTasks.length} tasks done
                        </p>
                      </div>
                    </div>

                    <div className="border-t border-[#F5F6FA] pt-3">
                      <span className="text-xs font-semibold text-[#737487] mb-2 block">
                        Assigned Tasks:
                      </span>
                      {mTasks.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {mTasks.map((t) => (
                            <div
                              key={t.id}
                              onClick={() => openTaskDrawer(t)}
                              className="p-2.5 rounded-[10px] bg-[#F5F6FA] border border-[#E8E8F0] flex items-center justify-between text-xs cursor-pointer hover:border-[#6C5CE7]/40"
                            >
                              <div className="flex items-center space-x-2 overflow-hidden">
                                <span
                                  className={`w-2 h-2 rounded-full shrink-0 ${
                                    t.status === 'DONE'
                                      ? 'bg-[#2DBD85]'
                                      : t.status === 'IN_PROGRESS'
                                      ? 'bg-[#6C5CE7]'
                                      : 'bg-[#A0A1B2]'
                                  }`}
                                />
                                <span className="font-medium text-[#191927] truncate">{t.title}</span>
                              </div>
                              <StatusBadge status={t.status} />
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-[#A0A1B2] italic">No tasks assigned to this milestone yet.</p>
                      )}
                    </div>
                  </div>
                );
              })}

              {milestones.length === 0 && (
                <div className="p-8 text-center text-[#737487] bg-white border border-dashed border-[#E8E8F0] rounded-[16px]">
                  <Target className="w-8 h-8 text-[#A0A1B2] mx-auto mb-2" />
                  <p className="text-sm font-semibold text-[#191927]">No milestones created yet</p>
                  <p className="text-xs text-[#737487] mt-1">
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
              <h2 className="text-sm font-semibold text-[#191927] flex items-center space-x-2">
                <TrendingUp className="w-4 h-4 text-[#2DBD85]" />
                <span>Requirements Execution Coverage Matrix</span>
              </h2>
              <p className="text-xs text-[#737487] mt-0.5">
                Inspect every requirement from the Living PRD to ensure engineering tasks exist and are progressing.
              </p>
            </div>

            <div className="border border-[#E8E8F0] rounded-[16px] overflow-x-auto bg-white">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F5F6FA] border-b border-[#E8E8F0] text-[#737487] uppercase font-mono">
                  <tr>
                    <th className="py-2.5 px-4">Stable ID</th>
                    <th className="py-2.5 px-4">Requirement Title</th>
                    <th className="py-2.5 px-4">PRD Status</th>
                    <th className="py-2.5 px-4">Priority</th>
                    <th className="py-2.5 px-4">Execution Status</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5F6FA]">
                  {requirements.map((req) => {
                    const linkedTasks = tasks.filter(
                      (t) =>
                        t.relatedArtifactId === req.identifier ||
                        t.relatedArtifactId === req.id,
                    );
                    const isCovered = linkedTasks.length > 0;
                    const doneTasks = linkedTasks.filter((t) => t.status === 'DONE').length;

                    return (
                      <tr key={req.id} className="hover:bg-[#F4F1FF]/50 transition-colors">
                        <td className="py-3 px-4 font-mono font-semibold text-[#6C5CE7]">
                          {req.identifier}
                        </td>
                        <td className="py-3 px-4 font-medium text-[#191927]">{req.title}</td>
                        <td className="py-3 px-4">
                          <StatusBadge status={req.status} />
                        </td>
                        <td className="py-3 px-4 font-mono text-[#737487] uppercase">
                          {req.priority}
                        </td>
                        <td className="py-3 px-4">
                          {isCovered ? (
                            <div className="flex items-center space-x-2">
                              <span className="text-[#2DBD85] font-semibold">
                                {doneTasks}/{linkedTasks.length} tasks done
                              </span>
                              <div className="w-16 bg-[#F5F6FA] h-1.5 rounded-full overflow-hidden border border-[#E8E8F0]">
                                <div
                                  className="bg-[#2DBD85] h-full"
                                  style={{
                                    width: `${Math.round((doneTasks / linkedTasks.length) * 100)}%`,
                                  }}
                                />
                              </div>
                            </div>
                          ) : (
                            <span className="inline-flex items-center space-x-1 text-[#F3A63B] font-semibold">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              <span>No tasks assigned</span>
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <SecondaryButton
                            size="sm"
                            onClick={() => openCreateTaskForRequirement(req.identifier)}
                          >
                            + Link Task
                          </SecondaryButton>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Drag Resizer + Concerns Quality Gate Drawer */}
        {isConcernsOpen && (
          <>
            <div
              onMouseDown={startConcernsResize}
              className="w-1 bg-[#E8E8F0] hover:bg-[#6C5CE7]/60 cursor-col-resize active:bg-[#6C5CE7] transition-colors shrink-0 z-10"
              title="Drag to resize concerns"
            />
            <div
              style={{ width: `${concernsWidth}px` }}
              className="bg-white border-l border-[#E8E8F0] flex flex-col shrink-0 p-4 space-y-3 overflow-y-auto select-none"
            >
              <div className="flex items-center justify-between pb-2 border-b border-[#E8E8F0]">
                <span className="text-xs font-semibold text-[#191927] flex items-center gap-1.5 tabular-nums">
                  <AlertOctagon className="w-3.5 h-3.5 text-[#F3A63B]" />
                  <span>Quality gates ({concerns.length})</span>
                </span>
                <button
                  onClick={() => setIsConcernsOpen(false)}
                  title="Close quality gates drawer"
                  aria-label="Close quality gates drawer"
                  className="p-1 rounded-lg text-[#737487] hover:text-[#191927] hover:bg-[#F5F6FA]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-xs text-[#737487] leading-relaxed">
                Lifecycle progression: OPEN -&gt; ACKNOWLEDGED -&gt; IN_PROGRESS -&gt; RESOLVED -&gt; VERIFIED.
              </p>
              <div className="space-y-3">
                {concerns.map((c) => {
                  const currentStepIdx = CONCERN_STEPS.indexOf(c.status);
                  const isVerified = c.status === 'VERIFIED';
                  return (
                    <div
                      key={c.id}
                      className="p-3.5 rounded-[12px] bg-[#F5F6FA] border border-[#E8E8F0] space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#191927]">{c.title}</span>
                        <StatusBadge status={c.priority} />
                      </div>
                      <div className="flex items-center justify-between text-[10px] font-mono py-1">
                        {CONCERN_STEPS.map((step, idx) => (
                          <span
                            key={step}
                            className={`font-semibold ${
                              idx <= currentStepIdx ? 'text-[#6C5CE7]' : 'text-[#A0A1B2]'
                            }`}
                          >
                            {step.substring(0, 3)}
                          </span>
                        ))}
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <StatusBadge status={c.status} />
                        {!isVerified ? (
                          <SecondaryButton
                            size="sm"
                            onClick={() => handleAdvanceConcern(c.id, c.status)}
                          >
                            <span>Advance</span>
                            <ArrowRight className="w-3 h-3" />
                          </SecondaryButton>
                        ) : (
                          <span className="flex items-center space-x-1 text-xs font-semibold text-[#2DBD85]">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Verified</span>
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
                {concerns.length === 0 && (
                  <div className="h-36 flex flex-col items-center justify-center text-center text-[#737487]">
                    <ShieldCheck className="w-7 h-7 text-[#2DBD85] mb-1" />
                    <p className="text-xs">No active concerns</p>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Task Detail Edit Drawer */}
      <DetailDrawer
        open={Boolean(selectedTask)}
        title="Task Details"
        subtitle={selectedTask?.relatedArtifactId ? `Linked ${selectedTask.relatedArtifactId}` : 'Edit task & assignment'}
        onClose={() => setSelectedTask(null)}
      >
        <form onSubmit={handleSaveTaskEdits} className="space-y-4 text-xs">
          <div>
            <label className="block font-medium text-[#737487] mb-1">Title</label>
            <input
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              required
              className="w-full h-9 bg-[#F5F6FA] border border-[#E8E8F0] rounded-[9px] px-3 text-[#191927] outline-none focus:border-[#6C5CE7]"
            />
          </div>
          <div>
            <label className="block font-medium text-[#737487] mb-1">Description</label>
            <textarea
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              rows={3}
              className="w-full bg-[#F5F6FA] border border-[#E8E8F0] rounded-[9px] p-3 text-[#191927] outline-none focus:border-[#6C5CE7] resize-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-[#737487] mb-1">Status</label>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value)}
                className="w-full h-9 bg-[#F5F6FA] border border-[#E8E8F0] rounded-[9px] px-2.5 text-[#191927] outline-none focus:border-[#6C5CE7]"
              >
                <option value="BACKLOG">Refine / Backlog</option>
                <option value="TODO">To Do</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="IN_REVIEW">Review</option>
                <option value="DONE">Deploy / Done</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-[#737487] mb-1">Priority</label>
              <select
                value={editPriority}
                onChange={(e) => setEditPriority(e.target.value)}
                className="w-full h-9 bg-[#F5F6FA] border border-[#E8E8F0] rounded-[9px] px-2.5 text-[#191927] outline-none focus:border-[#6C5CE7]"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-[#737487] mb-1">Assignee</label>
              <select
                value={editAssigneeId}
                onChange={(e) => setEditAssigneeId(e.target.value)}
                className="w-full h-9 bg-[#F5F6FA] border border-[#E8E8F0] rounded-[9px] px-2.5 text-[#191927] outline-none focus:border-[#6C5CE7]"
              >
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.displayName || m.username}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-[#737487] mb-1">Due Date</label>
              <input
                type="date"
                value={editDueDate}
                onChange={(e) => setEditDueDate(e.target.value)}
                className="w-full h-9 bg-[#F5F6FA] border border-[#E8E8F0] rounded-[9px] px-2.5 text-[#191927] outline-none focus:border-[#6C5CE7]"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-[#E8E8F0]">
            <button
              type="button"
              onClick={() => setDeleteTarget(selectedTask)}
              className="h-8 px-3 rounded-[9px] bg-[#FEE2E2] text-[#EF6675] font-semibold flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
            <div className="flex gap-2">
              <SecondaryButton type="button" size="sm" onClick={() => setSelectedTask(null)}>
                Cancel
              </SecondaryButton>
              <PrimaryButton type="submit" size="sm" loading={savingTask}>
                Save Changes
              </PrimaryButton>
            </div>
          </div>
        </form>
      </DetailDrawer>

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        title="Delete Task"
        description={`Permanently delete "${deleteTarget?.title || 'this task'}"?`}
        confirmLabel="Delete Task"
        loading={deletingTask}
        onConfirm={handleDeleteTask}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Create Task Modal */}
      {isTaskModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#191927]/35 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E8E8F0] w-full max-w-md p-6 rounded-2xl shadow-2xl">
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-sm font-semibold text-[#191927]">Create Task</h3>
              <button onClick={() => setIsTaskModalOpen(false)} className="p-1 text-[#737487]" aria-label="Close modal">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#737487] mb-3">
              Link this task directly to a PRD requirement, milestone, and team member.
            </p>
            <form onSubmit={handleCreateTask} className="space-y-3">
              <input
                type="text"
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="Task title (e.g. Implement OAuth JWT strategy)..."
                className="w-full h-9 bg-[#F5F6FA] border border-[#E8E8F0] rounded-[9px] px-3 text-xs text-[#191927] outline-none focus:border-[#6C5CE7]"
                required
              />
              <textarea
                value={taskDesc}
                onChange={(e) => setTaskDesc(e.target.value)}
                placeholder="Description / acceptance criteria..."
                rows={2}
                className="w-full bg-[#F5F6FA] border border-[#E8E8F0] rounded-[9px] px-3 py-2 text-xs text-[#191927] outline-none focus:border-[#6C5CE7]"
              />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#737487] mb-1">Priority</label>
                  <select
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(e.target.value)}
                    className="w-full h-9 bg-[#F5F6FA] border border-[#E8E8F0] rounded-[9px] px-2.5 text-xs text-[#191927]"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="CRITICAL">Critical</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#737487] mb-1">Assignee</label>
                  <select
                    value={taskAssigneeId}
                    onChange={(e) => setTaskAssigneeId(e.target.value)}
                    className="w-full h-9 bg-[#F5F6FA] border border-[#E8E8F0] rounded-[9px] px-2.5 text-xs text-[#191927]"
                  >
                    <option value="">Unassigned</option>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.displayName || m.username}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#737487] mb-1">Target Milestone</label>
                  <select
                    value={taskMilestoneId}
                    onChange={(e) => setTaskMilestoneId(e.target.value)}
                    className="w-full h-9 bg-[#F5F6FA] border border-[#E8E8F0] rounded-[9px] px-2.5 text-xs text-[#191927]"
                  >
                    <option value="">None</option>
                    {milestones.map((m) => (
                      <option key={m.id} value={m.id}>{m.title}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#737487] mb-1">Requirement</label>
                  <select
                    value={taskRequirementId}
                    onChange={(e) => setTaskRequirementId(e.target.value)}
                    className="w-full h-9 bg-[#F5F6FA] border border-[#E8E8F0] rounded-[9px] px-2.5 text-xs font-mono text-[#191927]"
                  >
                    <option value="">None</option>
                    {requirements.map((r) => (
                      <option key={r.id} value={r.identifier}>{r.identifier} - {r.title}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#E8E8F0]">
                <SecondaryButton type="button" size="sm" onClick={() => setIsTaskModalOpen(false)}>
                  Cancel
                </SecondaryButton>
                <PrimaryButton type="submit" size="sm">Create Task</PrimaryButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Milestone Modal */}
      {isMilestoneModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#191927]/35 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E8E8F0] w-full max-w-md p-6 rounded-2xl shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#191927]">Create Release Milestone</h3>
              <button onClick={() => setIsMilestoneModalOpen(false)} className="p-1 text-[#737487]" aria-label="Close">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateMilestone} className="space-y-3">
              <input
                type="text"
                value={milestoneTitle}
                onChange={(e) => setMilestoneTitle(e.target.value)}
                placeholder="e.g. Sprint 2 - Realtime Engine"
                className="w-full h-9 bg-[#F5F6FA] border border-[#E8E8F0] rounded-[9px] px-3 text-xs text-[#191927]"
                required
              />
              <textarea
                value={milestoneDesc}
                onChange={(e) => setMilestoneDesc(e.target.value)}
                placeholder="Scope and release targets..."
                rows={2}
                className="w-full bg-[#F5F6FA] border border-[#E8E8F0] rounded-[9px] px-3 py-2 text-xs text-[#191927]"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={milestoneStatus}
                  onChange={(e) => setMilestoneStatus(e.target.value)}
                  className="h-9 bg-[#F5F6FA] border border-[#E8E8F0] rounded-[9px] px-2.5 text-xs text-[#191927]"
                >
                  <option value="PLANNED">Planned</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="DELAYED">Delayed</option>
                </select>
                <input
                  type="date"
                  value={milestoneDate}
                  onChange={(e) => setMilestoneDate(e.target.value)}
                  className="h-9 bg-[#F5F6FA] border border-[#E8E8F0] rounded-[9px] px-2.5 text-xs text-[#191927]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#E8E8F0]">
                <SecondaryButton type="button" size="sm" onClick={() => setIsMilestoneModalOpen(false)}>
                  Cancel
                </SecondaryButton>
                <PrimaryButton type="submit" size="sm">Create Milestone</PrimaryButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Concern Modal */}
      {isConcernModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#191927]/35 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E8E8F0] w-full max-w-sm p-6 rounded-2xl shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#191927]">Raise Quality Concern</h3>
              <button onClick={() => setIsConcernModalOpen(false)} className="p-1 text-[#737487]" aria-label="Close">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateConcern} className="space-y-3">
              <input
                type="text"
                value={concernTitle}
                onChange={(e) => setConcernTitle(e.target.value)}
                placeholder="e.g. Ensure pooling does not hold advisory locks"
                className="w-full h-9 bg-[#F5F6FA] border border-[#E8E8F0] rounded-[9px] px-3 text-xs text-[#191927]"
                required
              />
              <select
                value={concernPriority}
                onChange={(e) => setConcernPriority(e.target.value)}
                className="w-full h-9 bg-[#F5F6FA] border border-[#E8E8F0] rounded-[9px] px-2.5 text-xs text-[#191927]"
              >
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#E8E8F0]">
                <SecondaryButton type="button" size="sm" onClick={() => setIsConcernModalOpen(false)}>
                  Cancel
                </SecondaryButton>
                <PrimaryButton type="submit" size="sm">Raise Concern</PrimaryButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
