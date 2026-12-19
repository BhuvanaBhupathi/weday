'use client';

import React, { useState, useEffect, useRef } from 'react';
import ServerRail from '../../components/layout/ServerRail';
import BandTopBar from '../../components/layout/BandTopBar';
import IdeFileTree from '../../components/layout/IdeFileTree';
import CrewPanel from '../../components/layout/CrewPanel';
import HomeView from '../../components/views/HomeView';
import OverviewView from '../../components/views/OverviewView';
import IntelligenceView from '../../components/views/IntelligenceView';
import PrdView from '../../components/views/PrdView';
import StageView from '../../components/views/StageView';
import ArchitectureView from '../../components/views/ArchitectureView';
import CodeView from '../../components/views/CodeView';
import TasksView from '../../components/views/TasksView';
import DecisionsView from '../../components/views/DecisionsView';
import TraceabilityView from '../../components/views/TraceabilityView';
import CanvasView from '../../components/canvas/CanvasView';
import { useWorkspaceStore } from '../../lib/store';
import { api } from '../../lib/api';
import { useRealtimeCollaboration } from '../../lib/socket';

export default function WorkspacePage() {
  const {
    user,
    setUser,
    bands,
    setBands,
    activeBand,
    setActiveBand,
    isHomeView,
    activeTab,
    setActiveTab,
    activeFilePath,
    isLeftExplorerOpen,
    isRightPanelOpen,
  } = useWorkspaceStore();

  // Keeps the socket in the active band's room (presence, live cursors,
  // canvas sync) and surfaces live event toasts. Must stay mounted for the
  // whole workspace — no other component emits join:band.
  useRealtimeCollaboration();

  const [loading, setLoading] = useState(true);

  // Opening (or switching) a Band lands on Overview unless already browsing a specific tab
  useEffect(() => {
    if (activeBand) setActiveTab('overview');
  }, [activeBand?.id]);

  // Column Resizing States for Band Workspace
  const [leftExplorerWidth, setLeftExplorerWidth] = useState(228);
  const [rightPanelWidth, setRightPanelWidth] = useState(256);
  const isDraggingLeftRef = useRef(false);
  const isDraggingRightRef = useRef(false);
  const dragStartXRef = useRef(0);
  const startWidthRef = useRef(0);

  useEffect(() => {
    function handleMouseMove(e: MouseEvent) {
      if (isDraggingLeftRef.current) {
        const delta = e.clientX - dragStartXRef.current;
        const newWidth = Math.max(180, Math.min(480, startWidthRef.current + delta));
        setLeftExplorerWidth(newWidth);
      } else if (isDraggingRightRef.current) {
        const delta = dragStartXRef.current - e.clientX;
        const newWidth = Math.max(180, Math.min(480, startWidthRef.current + delta));
        setRightPanelWidth(newWidth);
      }
    }

    function handleMouseUp() {
      if (isDraggingLeftRef.current || isDraggingRightRef.current) {
        isDraggingLeftRef.current = false;
        isDraggingRightRef.current = false;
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

  function startLeftResize(e: React.MouseEvent) {
    isDraggingLeftRef.current = true;
    dragStartXRef.current = e.clientX;
    startWidthRef.current = leftExplorerWidth;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  }

  function startRightResize(e: React.MouseEvent) {
    isDraggingRightRef.current = true;
    dragStartXRef.current = e.clientX;
    startWidthRef.current = rightPanelWidth;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  }

  useEffect(() => {
    checkAuth();
  }, []);

  async function checkAuth() {
    try {
      const me = await api.get('/auth/me');
      setUser(me);
      // Load user bands
      const userBands = await api.get('/bands/my');
      setBands(userBands || []);
      if (userBands && userBands.length > 0 && !activeBand && !isHomeView) {
        setActiveBand(userBands[0]);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="h-screen w-screen bg-[#F5F6FA] flex flex-col items-center justify-center space-y-4 select-none">
        <div className="flex items-center space-x-2">
          <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#7C6FF6] to-[#5B4BDF] flex items-center justify-center text-white font-bold text-sm shadow-sm">
            ✦
          </span>
          <span className="font-semibold text-2xl tracking-tight text-[#111827]">WEday</span>
        </div>
        <div className="w-5 h-5 rounded-full border-2 border-[#E5E7EB] border-t-[#6C5CE7] animate-spin" />
      </div>
    );
  }

  // Not logged in: prompt login
  if (!user) {
    return (
      <div className="h-screen w-screen bg-[#F5F6FA] flex flex-col items-center justify-center p-4">
        <div className="p-8 rounded-2xl bg-white border border-[#E5E7EB] text-center max-w-sm w-full space-y-4 shadow-xl">
          <div className="flex items-center justify-center space-x-2 mx-auto">
            <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#7C6FF6] to-[#5B4BDF] flex items-center justify-center text-white font-bold text-sm shadow-sm">
              ✦
            </span>
            <span className="font-semibold text-2xl tracking-tight text-[#111827]">WEday</span>
          </div>
          <h2 className="text-xl font-bold text-[#111827] tracking-tight">Welcome to WEday</h2>
          <p className="text-sm text-[#6B7280]">Authentication required to access the collaborative workspace.</p>
          <a
            href="/"
            className="block w-full py-2.5 rounded-full bg-gradient-to-r from-[#7C6FF6] to-[#5B4BDF] hover:from-[#6C5CE7] hover:to-[#4C3DC9] text-sm font-semibold text-white transition-all shadow-sm"
          >
            Go to Landing Page
          </a>
        </div>
      </div>
    );
  }


  return (
    <div className="flex h-screen w-screen bg-[#F5F6FA] text-[#111827] overflow-hidden select-none">
      {/* ─── SECTION 1: PINNED WORKSPACE RAIL ───────────── */}
      <ServerRail />

      {/* ─── MAIN PLATFORM BODY ─────────────────────────────────────────────── */}
      {isHomeView ? (
        /* HOME PAGE: 4-SECTION VIEW WITH DRAG RESIZING */
        <HomeView />
      ) : (
        /* BAND PAGE: IDE EXPLORER + WORKSPACE + CREW PANEL */
        <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
          {/* Top Bar */}
          <BandTopBar />

          {/* Workspace Body */}
          <div className="flex-1 flex overflow-hidden">
            {/* Left File Tree & Pinned Artifacts */}
            {isLeftExplorerOpen && (
              <>
                <IdeFileTree width={leftExplorerWidth} />
                <div
                  onMouseDown={startLeftResize}
                  className="w-1 bg-[#E5E7EB] hover:bg-[#6C5CE7]/60 cursor-col-resize active:bg-[#6C5CE7] transition-colors duration-150 shrink-0 z-10"
                  title="Drag to resize explorer"
                />
              </>
            )}

            {/* Center Viewport */}
            <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative bg-[#F5F6FA]">
              <div
                key={activeTab}
                className="flex-1 flex flex-col min-w-0 overflow-hidden relative bg-[#F5F6FA] animate-fade-in"
              >
                {activeTab === 'canvas' && <CanvasView />}
                {activeTab === 'overview' && <OverviewView />}
                {activeTab === 'intelligence' && <IntelligenceView />}
                {activeTab === 'prd' && <PrdView />}
                {activeTab === 'stage' && <StageView />}
                {activeTab === 'architecture' && <ArchitectureView />}
                {activeTab === 'decisions' && <DecisionsView />}
                {activeTab === 'code' && <CodeView />}
                {activeTab === 'tasks' && <TasksView />}
                {activeTab === 'traceability' && <TraceabilityView />}
              </div>
            </main>

            {/* Rightmost Crew Members Panel (Canvas has its own VC panel) */}
            {isRightPanelOpen && activeTab !== 'canvas' && (
              <>
                <div
                  onMouseDown={startRightResize}
                  className="w-1 bg-[#E5E7EB] hover:bg-[#6C5CE7]/60 cursor-col-resize active:bg-[#6C5CE7] transition-colors duration-150 shrink-0 z-10"
                  title="Drag to resize crew panel"
                />
                <CrewPanel width={rightPanelWidth} />
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
