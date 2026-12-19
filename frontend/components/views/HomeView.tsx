'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronRight,
  MessageSquare,
  Plus,
  Search,
  Send,
  Target,
  Users,
  X,
} from 'lucide-react';
import { useWorkspaceStore } from '../../lib/store';
import ScrollableHeader from '../ui/scrollable-header';
import { api } from '../../lib/api';

type FriendsTab = 'online' | 'all' | 'pending' | 'add_friend';

export default function HomeView() {
  const { user, bands, setActiveBand, setIsHomeView } = useWorkspaceStore();

  const [dmWidth, setDmWidth] = useState(260);
  const [tasksWidth, setTasksWidth] = useState(320);
  const isDraggingDm = useRef(false);
  const isDraggingTasks = useRef(false);

  const [selectedDmUser, setSelectedDmUser] = useState<any | null>(null);
  const [friendsTab, setFriendsTab] = useState<FriendsTab>('all');
  const [friendsSearch, setFriendsSearch] = useState('');

  const [crew, setCrew] = useState<any[]>([]);
  const [myTasks, setMyTasks] = useState<any[]>([]);
  const [dmMessages, setDmMessages] = useState<any[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const [isSending, setIsSending] = useState(false);

  const [addFriendInput, setAddFriendInput] = useState('');
  const [addFriendMsg, setAddFriendMsg] = useState('');
  const [copiedUsername, setCopiedUsername] = useState(false);

  useEffect(() => {
    loadHomeData();
  }, []);

  useEffect(() => {
    if (selectedDmUser) {
      loadDmMessages(selectedDmUser.id);
    }
  }, [selectedDmUser]);

  const handleMouseDownDm = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    isDraggingDm.current = true;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    const handleMouseMove = (ev: MouseEvent) => {
      if (!isDraggingDm.current) return;
      const newWidth = Math.max(200, Math.min(ev.clientX - 64, 420));
      setDmWidth(newWidth);
    };

    const handleMouseUp = () => {
      isDraggingDm.current = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  }, []);

  const handleMouseDownTasks = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    isDraggingTasks.current = true;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    const handleMouseMove = (ev: MouseEvent) => {
      if (!isDraggingTasks.current) return;
      const newWidth = Math.max(240, Math.min(window.innerWidth - ev.clientX, 480));
      setTasksWidth(newWidth);
    };

    const handleMouseUp = () => {
      isDraggingTasks.current = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  }, []);

  async function loadHomeData() {
    try {
      const [crewRes, tasksRes] = await Promise.all([
        api.get('/crew'),
        api.get('/tasks/my'),
      ]);
      setCrew(crewRes || []);
      setMyTasks(tasksRes || []);
    } catch (err) {
      console.error('Failed to load home data', err);
    }
  }

  async function loadDmMessages(targetUserId: string) {
    try {
      const msgs = await api.get(`/chat/dms/${targetUserId}`);
      setDmMessages(msgs || []);
    } catch (err) {
      console.error('Failed to load DM messages', err);
    }
  }

  async function handleSendDm(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedDmUser || !messageInput.trim() || isSending) return;
    setIsSending(true);
    try {
      const sent = await api.post(`/chat/dms/${selectedDmUser.id}`, {
        content: messageInput.trim(),
      });
      setDmMessages([...dmMessages, sent]);
      setMessageInput('');
    } catch (err: any) {
      alert(`Error sending message: ${err.message}`);
    } finally {
      setIsSending(false);
    }
  }

  async function handleAddFriendSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!addFriendInput.trim()) return;
    try {
      await api.post('/crew/request', { username: addFriendInput.trim() });
      setAddFriendMsg(`Request sent to ${addFriendInput.trim()}`);
      setAddFriendInput('');
      loadHomeData();
      setTimeout(() => setAddFriendMsg(''), 4000);
    } catch (err: any) {
      setAddFriendMsg(`Error: ${err.message}`);
    }
  }

  async function handleToggleTaskStatus(taskId: string, currentStatus: string) {
    try {
      const nextStatus = currentStatus === 'DONE' ? 'TODO' : 'DONE';
      await api.patch(`/tasks/${taskId}`, { status: nextStatus });
      setMyTasks(
        myTasks.map((t) =>
          t.id === taskId
            ? { ...t, status: nextStatus, completedAt: nextStatus === 'DONE' ? new Date() : null }
            : t,
        ),
      );
    } catch (err: any) {
      console.error('Task update failed', err);
    }
  }

  function copyUsername() {
    if (user?.username) {
      navigator.clipboard.writeText(user.username);
      setCopiedUsername(true);
      setTimeout(() => setCopiedUsername(false), 2000);
    }
  }

  const avatarSrc = (u: any) =>
    u?.avatarUrl ||
    `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(u?.displayName || u?.username || 'W')}`;

  const filteredCrew = crew.filter((item) => {
    const name = item.user?.displayName || item.user?.username || '';
    return name.toLowerCase().includes(friendsSearch.toLowerCase());
  });

  const tasksByBand = bands.map((b) => ({
    band: b,
    tasks: myTasks.filter((t) => t.bandId === b.id || t.band?.id === b.id),
  }));

  return (
    <div className="flex-1 flex h-full overflow-hidden bg-[#F5F6FA] text-[#111827] select-none">
      {/* Left Column: Direct Messages & Contacts */}
      <div
        style={{ width: `${dmWidth}px` }}
        className="bg-white border-r border-[#E5E7EB] flex flex-col shrink-0 overflow-hidden"
      >
        <div className="h-14 border-b border-[#E5E7EB] px-3 flex items-center shrink-0">
          <div className="w-full h-9 rounded-full bg-[#F5F6FA] border border-[#E5E7EB] px-3 flex items-center gap-2 text-[#6B7280] text-xs">
            <Search className="w-4 h-4 shrink-0 text-[#9CA3AF]" strokeWidth={1.5} />
            <input
              type="text"
              value={friendsSearch}
              onChange={(e) => setFriendsSearch(e.target.value)}
              placeholder="Search collaborators..."
              className="w-full bg-transparent text-xs text-[#111827] placeholder-[#9CA3AF] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          <button
            onClick={() => {
              setSelectedDmUser(null);
              setFriendsTab('all');
            }}
            className={`w-full h-9 px-3 rounded-xl flex items-center gap-2.5 text-xs font-medium transition-colors duration-150 border ${
              selectedDmUser === null
                ? 'bg-[#EEF2FF] text-[#5B4BDF] border-[#C7D2FE] font-semibold'
                : 'text-[#4B5565] hover:text-[#111827] hover:bg-[#F5F6FA] border-transparent'
            }`}
          >
            <Users className="w-4 h-4 shrink-0" strokeWidth={1.5} />
            <span>Collaborators</span>
          </button>

          <div className="space-y-1">
            <div className="flex items-center justify-between px-2 pb-1 text-xs font-medium text-[#6B7280]">
              <span>Direct messages</span>
              <button
                onClick={() => {
                  setSelectedDmUser(null);
                  setFriendsTab('add_friend');
                }}
                className="hover:text-[#5B4BDF] p-0.5 transition-colors duration-150"
                title="Add collaborator"
              >
                <Plus className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            {crew.map((item) => {
              const peer = item.user;
              const isSelected = selectedDmUser?.id === peer.id;
              return (
                <button
                  key={peer.id}
                  onClick={() => setSelectedDmUser(peer)}
                  className={`w-full px-2.5 py-2 rounded-xl flex items-center gap-2.5 text-xs transition-colors duration-150 border ${
                    isSelected
                      ? 'bg-[#EEF2FF] text-[#5B4BDF] border-[#C7D2FE]'
                      : 'text-[#4B5565] hover:text-[#111827] hover:bg-[#F5F6FA] border-transparent'
                  }`}
                >
                  <div className="relative shrink-0">
                    <img
                      src={avatarSrc(peer)}
                      alt={peer.displayName}
                      className="w-8 h-8 rounded-full border border-[#E5E7EB]"
                    />
                    <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#16A34A] border-2 border-white" />
                  </div>
                  <div className="min-w-0 flex-1 text-left">
                    <p className="font-semibold text-xs text-[#111827] truncate">{peer.displayName}</p>
                    <p className="text-xs text-[#6B7280] font-mono truncate">@{peer.username}</p>
                  </div>
                </button>
              );
            })}

            {crew.length === 0 && (
              <p className="text-xs text-[#6B7280] px-2 py-4">No direct messages yet</p>
            )}
          </div>
        </div>

        {user && (
          <div className="h-14 bg-white border-t border-[#E5E7EB] px-3 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative shrink-0">
                <img
                  src={avatarSrc(user)}
                  alt={user.displayName}
                  className="w-8 h-8 rounded-full border border-[#E5E7EB]"
                />
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#16A34A] border-2 border-white" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#111827] truncate">{user.displayName}</p>
                <button
                  onClick={copyUsername}
                  className="text-xs text-[#6B7280] hover:text-[#111827] font-mono flex items-center gap-1"
                  title="Copy username"
                >
                  <span className="truncate">@{user.username}</span>
                  {copiedUsername && <Check className="w-3 h-3 text-[#16A34A]" strokeWidth={1.5} />}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Drag Resizer */}
      <div
        onMouseDown={handleMouseDownDm}
        className="w-1 bg-[#E5E7EB] hover:bg-[#6C5CE7]/60 active:bg-[#6C5CE7] cursor-col-resize transition-colors duration-150 shrink-0 z-10"
      />

      {/* Center: Collaborators or Direct Message Thread */}
      <div className="flex-1 flex flex-col min-w-0 h-full bg-[#F5F6FA] overflow-hidden">
        {selectedDmUser ? (
          <div className="flex-1 flex flex-col h-full overflow-hidden">
            <div className="h-14 border-b border-[#E5E7EB] px-6 flex items-center justify-between bg-white shrink-0">
              <div className="flex items-center gap-3">
                <img
                  src={avatarSrc(selectedDmUser)}
                  alt={selectedDmUser.displayName}
                  className="w-7 h-7 rounded-full border border-[#E5E7EB]"
                />
                <div>
                  <span className="font-semibold text-sm text-[#111827]">
                    {selectedDmUser.displayName}
                  </span>
                  <span className="text-xs text-[#6B7280] font-mono ml-2">
                    @{selectedDmUser.username}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setSelectedDmUser(null)}
                title="Close conversation"
                aria-label="Close conversation"
                className="p-1.5 rounded-lg bg-[#F8F9FC] hover:bg-[#F3F4F6] border border-[#E5E7EB] text-[#6B7280] hover:text-[#111827]"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <div className="flex-1 p-6 overflow-y-auto space-y-4">
              {dmMessages.map((msg) => {
                const isMe = msg.authorId === user?.id || msg.senderId === user?.id;
                return (
                  <div key={msg.id} className="flex items-start gap-3 select-text">
                    <img
                      src={avatarSrc(msg.author)}
                      alt={msg.author?.displayName || 'User'}
                      className="w-8 h-8 rounded-full shrink-0 border border-[#E5E7EB] mt-0.5"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-[#111827]">
                          {msg.author?.displayName ||
                            (isMe ? user?.displayName : selectedDmUser.displayName)}
                        </span>
                        <span className="text-xs text-[#6B7280] font-mono tabular-nums">
                          {new Date(msg.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <p className="text-sm text-[#111827] mt-1 leading-relaxed bg-white px-3.5 py-2.5 rounded-2xl border border-[#E5E7EB] shadow-xs inline-block max-w-xl">
                        {msg.content}
                      </p>
                    </div>
                  </div>
                );
              })}

              {dmMessages.length === 0 && (
                <p className="text-xs text-[#6B7280] text-center py-10">
                  Start a direct engineering conversation with @{selectedDmUser.username}
                </p>
              )}
            </div>

            <form
              onSubmit={handleSendDm}
              className="p-4 bg-white border-t border-[#E5E7EB] shrink-0"
            >
              <div className="relative flex items-center">
                <input
                  type="text"
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  placeholder={`Message @${selectedDmUser.displayName}`}
                  className="w-full bg-[#F5F6FA] border border-[#E5E7EB] rounded-full px-4 py-2.5 text-sm text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#6C5CE7] pr-12"
                />
                <button
                  type="submit"
                  disabled={!messageInput.trim() || isSending}
                  className="absolute right-2 p-2 rounded-full bg-gradient-to-r from-[#7C6FF6] to-[#5B4BDF] text-white disabled:opacity-30 transition-all duration-150"
                >
                  <Send className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="flex-1 flex flex-col h-full overflow-hidden">
            {/* Friends Top Bar (Slide Bar + Close) */}
            <ScrollableHeader
              heightClass="h-14"
              onClose={bands.length > 0 ? () => setIsHomeView(false) : undefined}
              closeLabel="Return to project workspace"
            >
              <div className="flex items-center gap-4 shrink-0">
                <div className="flex items-center gap-2 text-[#111827] font-semibold text-sm">
                  <Users className="w-4 h-4 text-[#6C5CE7]" strokeWidth={1.5} />
                  <span>Collaborators</span>
                </div>

                <div className="h-4 w-px bg-[#E5E7EB]" />

                <div className="flex items-center gap-1.5 text-xs font-medium">
                  <button
                    onClick={() => setFriendsTab('online')}
                    className={`h-8 px-3 rounded-full whitespace-nowrap transition-colors duration-150 ${
                      friendsTab === 'online'
                        ? 'bg-[#EEF2FF] text-[#5B4BDF] font-semibold'
                        : 'text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6]'
                    }`}
                  >
                    Online
                  </button>
                  <button
                    onClick={() => setFriendsTab('all')}
                    className={`h-8 px-3 rounded-full whitespace-nowrap transition-colors duration-150 tabular-nums ${
                      friendsTab === 'all'
                        ? 'bg-[#EEF2FF] text-[#5B4BDF] font-semibold'
                        : 'text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6]'
                    }`}
                  >
                    All ({crew.length})
                  </button>
                  <button
                    onClick={() => setFriendsTab('add_friend')}
                    className={`h-8 px-3.5 rounded-full border whitespace-nowrap transition-colors duration-150 ${
                      friendsTab === 'add_friend'
                        ? 'bg-gradient-to-r from-[#7C6FF6] to-[#5B4BDF] text-white border-[#5B4BDF] font-semibold'
                        : 'bg-white text-[#111827] border-[#E5E7EB] hover:bg-[#F5F6FA]'
                    }`}
                  >
                    Add collaborator
                  </button>
                </div>
              </div>
            </ScrollableHeader>

            <div className="flex-1 p-6 md:p-8 overflow-y-auto space-y-6">
              {friendsTab === 'add_friend' ? (
                <div className="max-w-md p-6 rounded-2xl bg-white border border-[#E5E7EB] shadow-sm space-y-4">
                  <h3 className="text-base font-semibold text-[#111827]">Add collaborator</h3>
                  <p className="text-sm text-[#6B7280] leading-relaxed">
                    Connect with teammates to review PRDs, annotate architecture graphs, and message directly.
                  </p>

                  <form onSubmit={handleAddFriendSubmit} className="flex gap-2">
                    <input
                      type="text"
                      value={addFriendInput}
                      onChange={(e) => setAddFriendInput(e.target.value)}
                      placeholder="WEday username"
                      className="flex-1 bg-[#F8F9FC] border border-[#E5E7EB] rounded-full px-4 py-2 text-sm text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#6C5CE7]"
                      required
                    />
                    <button
                      type="submit"
                      className="h-10 px-4 rounded-full bg-gradient-to-r from-[#7C6FF6] to-[#5B4BDF] text-white text-xs font-semibold shadow-sm"
                    >
                      Send invite
                    </button>
                  </form>

                  {addFriendMsg && (
                    <div className="p-3 rounded-xl bg-[#EEF2FF] border border-[#C7D2FE] text-xs text-[#5B4BDF]">
                      {addFriendMsg}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4 max-w-3xl">
                  <p className="text-xs font-semibold text-[#6B7280] tabular-nums">
                    Connected ({filteredCrew.length})
                  </p>

                  <div className="divide-y divide-[#F3F4F6] rounded-2xl bg-white border border-[#E5E7EB] shadow-sm">
                    {filteredCrew.map((item) => {
                      const peer = item.user;
                      return (
                        <div
                          key={peer.id}
                          className="p-4 flex items-center justify-between gap-4"
                        >
                          <div className="flex items-center gap-3">
                            <div className="relative">
                              <img
                                src={avatarSrc(peer)}
                                alt={peer.displayName}
                                className="w-9 h-9 rounded-full border border-[#E5E7EB]"
                              />
                              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#16A34A] border-2 border-white" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-semibold text-[#111827]">
                                  {peer.displayName}
                                </span>
                                <span className="text-xs text-[#6B7280] font-mono">
                                  @{peer.username}
                                </span>
                              </div>
                              <p className="text-xs text-[#6B7280]">Workspace collaborator</p>
                            </div>
                          </div>

                          <button
                            onClick={() => setSelectedDmUser(peer)}
                            className="h-8 px-3.5 rounded-full bg-[#F8F9FC] hover:bg-[#EEF2FF] text-[#111827] hover:text-[#5B4BDF] text-xs font-medium flex items-center gap-1.5 border border-[#E5E7EB] transition-colors duration-150"
                          >
                            <MessageSquare className="w-3.5 h-3.5" strokeWidth={1.5} />
                            <span>Message</span>
                          </button>
                        </div>
                      );
                    })}

                    {filteredCrew.length === 0 && (
                      <div className="p-10 text-center text-xs text-[#6B7280]">
                        No collaborators found
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Drag Resizer */}
      <div
        onMouseDown={handleMouseDownTasks}
        className="w-1 bg-[#E5E7EB] hover:bg-[#6C5CE7]/60 active:bg-[#6C5CE7] cursor-col-resize transition-colors duration-150 shrink-0 z-10"
      />

      {/* Right Column: Assigned Tasks */}
      <div
        style={{ width: `${tasksWidth}px` }}
        className="bg-white border-l border-[#E5E7EB] flex flex-col shrink-0 overflow-hidden"
      >
        <div className="h-14 border-b border-[#E5E7EB] px-4 flex items-center justify-between shrink-0">
          <span className="text-xs font-semibold text-[#111827] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#6C5CE7]" strokeWidth={1.5} />
            <span>My tasks</span>
          </span>
          <span className="text-xs font-mono text-[#6B7280] tabular-nums">
            {myTasks.length} assigned
          </span>
        </div>

        <div className="flex-1 p-4 overflow-y-auto space-y-6">
          {tasksByBand.map(({ band, tasks }) => (
            <div key={band.id} className="space-y-2">
              <div className="flex items-center justify-between pb-1.5 border-b border-[#E5E7EB]">
                <button
                  onClick={() => {
                    setActiveBand(band);
                    setIsHomeView(false);
                  }}
                  className="flex items-center gap-1.5 text-xs font-semibold text-[#111827] hover:text-[#5B4BDF] transition-colors duration-150"
                >
                  <span>{band.name}</span>
                  <ChevronRight className="w-3.5 h-3.5 text-[#9CA3AF]" strokeWidth={1.5} />
                </button>
                <span className="text-xs font-mono text-[#6B7280] tabular-nums">
                  {tasks.filter((t) => t.status === 'DONE').length}/{tasks.length}
                </span>
              </div>

              <div className="space-y-2">
                {tasks.map((task) => {
                  const isDone = task.status === 'DONE';
                  return (
                    <div
                      key={task.id}
                      className="p-3 rounded-xl bg-[#F8F9FC] border border-[#E5E7EB] flex items-start gap-2.5 text-xs"
                    >
                      <button
                        onClick={() => handleToggleTaskStatus(task.id, task.status)}
                        className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors duration-150 ${
                          isDone
                            ? 'bg-[#6C5CE7] border-[#6C5CE7] text-white'
                            : 'bg-white border-[#CBD5E1] hover:border-[#6C5CE7]'
                        }`}
                      >
                        {isDone && <Check className="w-3 h-3" strokeWidth={2} />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-xs font-medium leading-snug truncate ${
                            isDone ? 'line-through text-[#9CA3AF]' : 'text-[#111827]'
                          }`}
                        >
                          {task.title}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span
                            className={`text-[11px] font-mono px-1.5 py-0.5 rounded-full ${
                              task.priority === 'HIGH' || task.priority === 'CRITICAL'
                                ? 'bg-[#FEE2E2] text-[#DC2626]'
                                : 'bg-[#F3F4F6] text-[#6B7280]'
                            }`}
                          >
                            {task.priority.toLowerCase()}
                          </span>
                          {task.milestone && (
                            <span className="text-xs text-[#6B7280] flex items-center gap-1 truncate">
                              <Target className="w-3 h-3 shrink-0" strokeWidth={1.5} />
                              <span className="truncate">{task.milestone.title}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {tasks.length === 0 && (
                  <p className="text-xs text-[#6B7280] px-1 py-1">No tasks assigned</p>
                )}
              </div>
            </div>
          ))}

          {bands.length === 0 && (
            <p className="p-6 text-center text-xs text-[#6B7280]">No projects joined yet</p>
          )}
        </div>
      </div>
    </div>
  );
}
