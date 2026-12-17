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
    <div className="flex-1 flex h-full overflow-hidden bg-[#0B0D14] text-[#EEF0F5] select-none">
      {/* Left Column: Direct Messages & Contacts */}
      <div
        style={{ width: `${dmWidth}px` }}
        className="bg-[#07080D] border-r border-[rgba(238,240,245,0.08)] flex flex-col shrink-0 overflow-hidden"
      >
        <div className="h-14 border-b border-[rgba(238,240,245,0.08)] px-3 flex items-center shrink-0">
          <div className="w-full h-9 rounded-lg bg-[#11141C] border border-[rgba(238,240,245,0.08)] px-3 flex items-center gap-2 text-[#7A8296] text-xs">
            <Search className="w-4 h-4 shrink-0" strokeWidth={1.5} />
            <input
              type="text"
              value={friendsSearch}
              onChange={(e) => setFriendsSearch(e.target.value)}
              placeholder="Search"
              className="w-full bg-transparent text-xs text-[#EEF0F5] placeholder-[#7A8296] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          <button
            onClick={() => {
              setSelectedDmUser(null);
              setFriendsTab('all');
            }}
            className={`w-full h-9 px-3 rounded-lg flex items-center gap-2.5 text-xs font-medium transition-colors duration-150 border ${
              selectedDmUser === null
                ? 'bg-[#1A1E28] text-[#EEF0F5] border-[rgba(238,240,245,0.12)]'
                : 'text-[#A3A9B8] hover:text-[#EEF0F5] hover:bg-[#11141C] border-transparent'
            }`}
          >
            <Users className="w-4 h-4 text-[#7A8296] shrink-0" strokeWidth={1.5} />
            <span>Collaborators</span>
          </button>

          <div className="space-y-1">
            <div className="flex items-center justify-between px-2 pb-1 text-xs font-medium text-[#7A8296]">
              <span>Direct messages</span>
              <button
                onClick={() => {
                  setSelectedDmUser(null);
                  setFriendsTab('add_friend');
                }}
                className="hover:text-[#EEF0F5] p-0.5 transition-colors duration-150"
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
                  className={`w-full px-2.5 py-2 rounded-lg flex items-center gap-2.5 text-xs transition-colors duration-150 border ${
                    isSelected
                      ? 'bg-[#1A1E28] text-[#EEF0F5] border-[rgba(238,240,245,0.12)]'
                      : 'text-[#A3A9B8] hover:text-[#EEF0F5] hover:bg-[#11141C] border-transparent'
                  }`}
                >
                  <div className="relative shrink-0">
                    <img
                      src={avatarSrc(peer)}
                      alt={peer.displayName}
                      className="w-8 h-8 rounded-full border border-[rgba(238,240,245,0.12)]"
                    />
                    <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#4CC38A] border-2 border-[#07080D]" />
                  </div>
                  <div className="min-w-0 flex-1 text-left">
                    <p className="font-medium text-xs text-[#EEF0F5] truncate">{peer.displayName}</p>
                    <p className="text-xs text-[#7A8296] font-mono truncate">@{peer.username}</p>
                  </div>
                </button>
              );
            })}

            {crew.length === 0 && (
              <p className="text-xs text-[#7A8296] px-2 py-4">No direct messages yet</p>
            )}
          </div>
        </div>

        {user && (
          <div className="h-14 bg-[#07080D] border-t border-[rgba(238,240,245,0.08)] px-3 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative shrink-0">
                <img
                  src={avatarSrc(user)}
                  alt={user.displayName}
                  className="w-8 h-8 rounded-full border border-[rgba(238,240,245,0.12)]"
                />
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#4CC38A] border-2 border-[#07080D]" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#EEF0F5] truncate">{user.displayName}</p>
                <button
                  onClick={copyUsername}
                  className="text-xs text-[#7A8296] hover:text-[#EEF0F5] font-mono flex items-center gap-1"
                  title="Copy username"
                >
                  <span className="truncate">@{user.username}</span>
                  {copiedUsername && <Check className="w-3 h-3 text-[#4CC38A]" strokeWidth={1.5} />}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Drag Resizer */}
      <div
        onMouseDown={handleMouseDownDm}
        className="w-1 bg-[rgba(238,240,245,0.06)] hover:bg-[#3B82F6]/60 active:bg-[#3B82F6] cursor-col-resize transition-colors duration-150 shrink-0 z-10"
      />

      {/* Center: Collaborators or Direct Message Thread */}
      <div className="flex-1 flex flex-col min-w-0 h-full bg-[#0B0D14] overflow-hidden">
        {selectedDmUser ? (
          <div className="flex-1 flex flex-col h-full overflow-hidden">
            <div className="h-14 border-b border-[rgba(238,240,245,0.08)] px-6 flex items-center justify-between bg-[#07080D] shrink-0">
              <div className="flex items-center gap-3">
                <img
                  src={avatarSrc(selectedDmUser)}
                  alt={selectedDmUser.displayName}
                  className="w-7 h-7 rounded-full border border-[rgba(238,240,245,0.12)]"
                />
                <div>
                  <span className="font-medium text-sm text-[#EEF0F5]">
                    {selectedDmUser.displayName}
                  </span>
                  <span className="text-xs text-[#7A8296] font-mono ml-2">
                    @{selectedDmUser.username}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setSelectedDmUser(null)}
                title="Close conversation"
                aria-label="Close conversation"
                className="p-1.5 rounded-lg bg-[#11141C] hover:bg-[#1A1E28] border border-[rgba(238,240,245,0.08)] text-[#A3A9B8] hover:text-white"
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
                      className="w-8 h-8 rounded-full shrink-0 border border-[rgba(238,240,245,0.12)] mt-0.5"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-[#EEF0F5]">
                          {msg.author?.displayName ||
                            (isMe ? user?.displayName : selectedDmUser.displayName)}
                        </span>
                        <span className="text-xs text-[#7A8296] font-mono tabular-nums">
                          {new Date(msg.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <p className="text-sm text-[#EEF0F5] mt-1 leading-relaxed bg-[#11141C] px-3.5 py-2.5 rounded-lg border border-[rgba(238,240,245,0.08)] inline-block max-w-xl">
                        {msg.content}
                      </p>
                    </div>
                  </div>
                );
              })}

              {dmMessages.length === 0 && (
                <p className="text-xs text-[#7A8296] text-center py-10">
                  Start a direct engineering conversation with @{selectedDmUser.username}
                </p>
              )}
            </div>

            <form
              onSubmit={handleSendDm}
              className="p-4 bg-[#07080D] border-t border-[rgba(238,240,245,0.08)] shrink-0"
            >
              <div className="relative flex items-center">
                <input
                  type="text"
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  placeholder={`Message @${selectedDmUser.displayName}`}
                  className="w-full bg-[#11141C] border border-[rgba(238,240,245,0.1)] rounded-lg px-4 py-2.5 text-sm text-[#EEF0F5] placeholder-[#7A8296] focus:outline-none focus:border-[#3B82F6] pr-12"
                />
                <button
                  type="submit"
                  disabled={!messageInput.trim() || isSending}
                  className="absolute right-2 p-1.5 rounded-md bg-[#EEF0F5] hover:bg-white text-[#0B0D14] disabled:opacity-30 transition-colors duration-150"
                >
                  <Send className="w-4 h-4" strokeWidth={1.5} />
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
                <div className="flex items-center gap-2 text-[#EEF0F5] font-medium text-sm">
                  <Users className="w-4 h-4 text-[#7A8296]" strokeWidth={1.5} />
                  <span>Collaborators</span>
                </div>

                <div className="h-4 w-px bg-[rgba(238,240,245,0.08)]" />

                <div className="flex items-center gap-1.5 text-xs font-medium">
                  <button
                    onClick={() => setFriendsTab('online')}
                    className={`h-8 px-3 rounded-lg whitespace-nowrap transition-colors duration-150 ${
                      friendsTab === 'online'
                        ? 'bg-[#1A1E28] text-[#EEF0F5]'
                        : 'text-[#A3A9B8] hover:text-[#EEF0F5] hover:bg-[#11141C]'
                    }`}
                  >
                    Online
                  </button>
                  <button
                    onClick={() => setFriendsTab('all')}
                    className={`h-8 px-3 rounded-lg whitespace-nowrap transition-colors duration-150 tabular-nums ${
                      friendsTab === 'all'
                        ? 'bg-[#1A1E28] text-[#EEF0F5]'
                        : 'text-[#A3A9B8] hover:text-[#EEF0F5] hover:bg-[#11141C]'
                    }`}
                  >
                    All ({crew.length})
                  </button>
                  <button
                    onClick={() => setFriendsTab('add_friend')}
                    className={`h-8 px-3 rounded-lg border whitespace-nowrap transition-colors duration-150 ${
                      friendsTab === 'add_friend'
                        ? 'bg-[#3B82F6] text-white border-[#3B82F6]'
                        : 'bg-[#11141C] text-[#EEF0F5] border-[rgba(238,240,245,0.1)] hover:bg-[#1A1E28]'
                    }`}
                  >
                    Add collaborator
                  </button>
                </div>
              </div>
            </ScrollableHeader>

            <div className="flex-1 p-6 md:p-8 overflow-y-auto space-y-6">
              {friendsTab === 'add_friend' ? (
                <div className="max-w-md space-y-4">
                  <h3 className="text-base font-medium text-[#EEF0F5]">Add collaborator</h3>
                  <p className="text-sm text-[#A3A9B8] leading-relaxed">
                    Connect with teammates to review PRDs, annotate architecture graphs, and message directly.
                  </p>

                  <form onSubmit={handleAddFriendSubmit} className="flex gap-2">
                    <input
                      type="text"
                      value={addFriendInput}
                      onChange={(e) => setAddFriendInput(e.target.value)}
                      placeholder="WEday username"
                      className="flex-1 bg-[#11141C] border border-[rgba(238,240,245,0.1)] rounded-lg px-3.5 py-2 text-sm text-[#EEF0F5] placeholder-[#7A8296] focus:outline-none focus:border-[#3B82F6]"
                      required
                    />
                    <button
                      type="submit"
                      className="h-10 px-4 rounded-lg bg-[#EEF0F5] hover:bg-white text-[#0B0D14] text-xs font-medium"
                    >
                      Send invite
                    </button>
                  </form>

                  {addFriendMsg && (
                    <div className="p-3 rounded-lg bg-[#11141C] border border-[rgba(238,240,245,0.1)] text-xs text-[#EEF0F5]">
                      {addFriendMsg}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4 max-w-3xl">
                  <p className="text-xs font-medium text-[#7A8296] tabular-nums">
                    Connected ({filteredCrew.length})
                  </p>

                  <div className="divide-y divide-[rgba(238,240,245,0.06)] rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.08)]">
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
                                className="w-9 h-9 rounded-full border border-[rgba(238,240,245,0.12)]"
                              />
                              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#4CC38A] border-2 border-[#11141C]" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-medium text-[#EEF0F5]">
                                  {peer.displayName}
                                </span>
                                <span className="text-xs text-[#7A8296] font-mono">
                                  @{peer.username}
                                </span>
                              </div>
                              <p className="text-xs text-[#7A8296]">Workspace collaborator</p>
                            </div>
                          </div>

                          <button
                            onClick={() => setSelectedDmUser(peer)}
                            className="h-8 px-3 rounded-lg bg-[#1A1E28] hover:bg-[#232836] text-[#EEF0F5] text-xs font-medium flex items-center gap-1.5 border border-[rgba(238,240,245,0.08)] transition-colors duration-150"
                          >
                            <MessageSquare className="w-3.5 h-3.5 text-[#7A8296]" strokeWidth={1.5} />
                            <span>Message</span>
                          </button>
                        </div>
                      );
                    })}

                    {filteredCrew.length === 0 && (
                      <div className="p-10 text-center text-xs text-[#7A8296]">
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
        className="w-1 bg-[rgba(238,240,245,0.06)] hover:bg-[#3B82F6]/60 active:bg-[#3B82F6] cursor-col-resize transition-colors duration-150 shrink-0 z-10"
      />

      {/* Right Column: Assigned Tasks */}
      <div
        style={{ width: `${tasksWidth}px` }}
        className="bg-[#07080D] border-l border-[rgba(238,240,245,0.08)] flex flex-col shrink-0 overflow-hidden"
      >
        <div className="h-14 border-b border-[rgba(238,240,245,0.08)] px-4 flex items-center justify-between shrink-0">
          <span className="text-xs font-medium text-[#EEF0F5] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#7A8296]" strokeWidth={1.5} />
            <span>My tasks</span>
          </span>
          <span className="text-xs font-mono text-[#7A8296] tabular-nums">
            {myTasks.length} assigned
          </span>
        </div>

        <div className="flex-1 p-4 overflow-y-auto space-y-6">
          {tasksByBand.map(({ band, tasks }) => (
            <div key={band.id} className="space-y-2">
              <div className="flex items-center justify-between pb-1.5 border-b border-[rgba(238,240,245,0.08)]">
                <button
                  onClick={() => {
                    setActiveBand(band);
                    setIsHomeView(false);
                  }}
                  className="flex items-center gap-1.5 text-xs font-medium text-[#EEF0F5] hover:text-[#3B82F6] transition-colors duration-150"
                >
                  <span>{band.name}</span>
                  <ChevronRight className="w-3.5 h-3.5 text-[#7A8296]" strokeWidth={1.5} />
                </button>
                <span className="text-xs font-mono text-[#7A8296] tabular-nums">
                  {tasks.filter((t) => t.status === 'DONE').length}/{tasks.length}
                </span>
              </div>

              <div className="space-y-2">
                {tasks.map((task) => {
                  const isDone = task.status === 'DONE';
                  return (
                    <div
                      key={task.id}
                      className="p-3 rounded-lg bg-[#11141C] border border-[rgba(238,240,245,0.08)] flex items-start gap-2.5 text-xs"
                    >
                      <button
                        onClick={() => handleToggleTaskStatus(task.id, task.status)}
                        className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors duration-150 ${
                          isDone
                            ? 'bg-[#EEF0F5] border-[#EEF0F5] text-[#0B0D14]'
                            : 'border-[rgba(238,240,245,0.25)] hover:border-[#EEF0F5]'
                        }`}
                      >
                        {isDone && <Check className="w-3 h-3" strokeWidth={2} />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-xs font-medium leading-snug truncate ${
                            isDone ? 'line-through text-[#7A8296]' : 'text-[#EEF0F5]'
                          }`}
                        >
                          {task.title}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span
                            className={`text-xs font-mono ${
                              task.priority === 'HIGH' || task.priority === 'CRITICAL'
                                ? 'text-[#E5484D]'
                                : 'text-[#7A8296]'
                            }`}
                          >
                            {task.priority.toLowerCase()}
                          </span>
                          {task.milestone && (
                            <span className="text-xs text-[#7A8296] flex items-center gap-1 truncate">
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
                  <p className="text-xs text-[#7A8296] px-1 py-1">No tasks assigned</p>
                )}
              </div>
            </div>
          ))}

          {bands.length === 0 && (
            <p className="p-6 text-center text-xs text-[#7A8296]">No projects joined yet</p>
          )}
        </div>
      </div>
    </div>
  );
}
