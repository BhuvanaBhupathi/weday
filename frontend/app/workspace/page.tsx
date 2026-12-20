'use client';

import React, { useState, useEffect, useRef } from 'react';
import AppSidebar from '../../components/design-system/AppSidebar';
import AppHeader from '../../components/design-system/AppHeader';
import CrewPanel from '../../components/layout/CrewPanel';
import HomeView from '../../components/views/HomeView';
import OverviewView from '../../components/views/OverviewView';
import ProjectsView from '../../components/views/ProjectsView';
import IntelligenceView from '../../components/views/IntelligenceView';
import PrdView from '../../components/views/PrdView';
import StageView from '../../components/views/StageView';
import ArchitectureView from '../../components/views/ArchitectureView';
import CodeView from '../../components/views/CodeView';
import TasksView from '../../components/views/TasksView';
import DecisionsView from '../../components/views/DecisionsView';
import TraceabilityView from '../../components/views/TraceabilityView';
import TeamView from '../../components/views/TeamView';
import IntegrationsView from '../../components/views/IntegrationsView';
import PublicationHubView from '../../components/views/PublicationHubView';
import SettingsView from '../../components/views/SettingsView';
import CanvasView from '../../components/canvas/CanvasView';
import { WedaySparkLogo } from '../../components/ui/weday-illustrations';
import { useWorkspaceStore } from '../../lib/store';
import { api } from '../../lib/api';
import { useRealtimeCollaboration } from '../../lib/socket';

export default function WorkspacePage() {
  const {
    user,
    setUser,
    setBands,
    activeBand,
    setActiveBand,
    isHomeView,
    activeTab,
    setActiveTab,
    isRightPanelOpen,
  } = useWorkspaceStore();

  useRealtimeCollaboration();

  const [loading, setLoading] = useState(true);
  const [rightPanelWidth, setRightPanelWidth] = useState(256);
  const isDraggingRightRef = useRef(false);
  const dragStartXRef = useRef(0);
  const startWidthRef = useRef(0);

  useEffect(() => {
    if (activeBand) setActiveTab('overview');
  }, [activeBand?.id, setActiveTab]);

  useEffect(() => {
    function handleMouseMove(e: MouseEvent) {
      if (isDraggingRightRef.current) {
        const delta = dragStartXRef.current - e.clientX;
        const newWidth = Math.max(200, Math.min(440, startWidthRef.current + delta));
        setRightPanelWidth(newWidth);
      }
    }
    function handleMouseUp() {
      if (isDraggingRightRef.current) {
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

  function startRightResize(e: React.MouseEvent) {
    isDraggingRightRef.current = true;
    dragStartXRef.current = e.clientX;
    startWidthRef.current = rightPanelWidth;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  }

  useEffect(() => {
    checkAuth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function checkAuth() {
    try {
      const me = await api.get('/auth/me');
      setUser(me);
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
        <div className="flex items-center space-x-2.5">
          <WedaySparkLogo className="w-9 h-9" />
          <span className="font-semibold text-2xl tracking-tight text-[#191927]">WEday</span>
        </div>
        <div className="w-5 h-5 rounded-full border-2 border-[#E8E8F0] border-t-[#6C5CE7] animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="h-screen w-screen bg-[#F5F6FA] flex flex-col items-center justify-center p-4">
        <div className="p-8 rounded-2xl bg-white border border-[#E8E8F0] text-center max-w-sm w-full space-y-4 shadow-xl">
          <div className="flex items-center justify-center space-x-2.5 mx-auto">
            <WedaySparkLogo className="w-9 h-9" />
            <span className="font-semibold text-2xl tracking-tight text-[#191927]">WEday</span>
          </div>
          <h2 className="text-xl font-bold text-[#191927] tracking-tight">Welcome to WEday</h2>
          <p className="text-sm text-[#737487]">
            Authentication required to access the collaborative workspace.
          </p>
          <a
            href="/"
            className="block w-full py-2.5 rounded-[9px] bg-[#6C5CE7] hover:bg-[#5B4BDF] text-sm font-semibold text-white transition-colors"
          >
            Go to Landing Page
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen bg-[#F5F6FA] text-[#191927] overflow-hidden select-none">
      {/* Unified Light Cloud-Lavender Left Sidebar */}
      <AppSidebar />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <AppHeader />

        {isHomeView ? (
          <HomeView />
        ) : (
          <div className="flex-1 flex overflow-hidden">
            <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative bg-[#F5F6FA]">
              <div
                key={activeTab}
                className="flex-1 flex flex-col min-w-0 overflow-hidden relative bg-[#F5F6FA] animate-fade-in"
              >
                {activeTab === 'overview' && <OverviewView />}
                {activeTab === 'projects' && <ProjectsView />}
                {activeTab === 'intelligence' && <IntelligenceView />}
                {activeTab === 'testing' && <IntelligenceView forcedSection="testing" />}
                {activeTab === 'risks' && <IntelligenceView forcedSection="risks" />}
                {activeTab === 'reports' && <IntelligenceView forcedSection="reports" />}
                {activeTab === 'planning' && <IntelligenceView forcedSection="planning" />}
                {activeTab === 'tasks' && <TasksView />}
                {activeTab === 'architecture' && <ArchitectureView />}
                {activeTab === 'prd' && <PrdView />}
                {activeTab === 'stage' && <StageView />}
                {activeTab === 'canvas' && <CanvasView />}
                {activeTab === 'code' && <CodeView />}
                {activeTab === 'traceability' && <TraceabilityView />}
                {activeTab === 'decisions' && <DecisionsView />}
                {activeTab === 'team' && <TeamView />}
                {activeTab === 'integrations' && <IntegrationsView />}
                {activeTab === 'client_portal' && <PublicationHubView />}
                {activeTab === 'settings' && <SettingsView />}
              </div>
            </main>

            {isRightPanelOpen && activeTab !== 'canvas' && (
              <>
                <div
                  onMouseDown={startRightResize}
                  className="w-1 bg-[#E8E8F0] hover:bg-[#6C5CE7]/60 cursor-col-resize active:bg-[#6C5CE7] transition-colors shrink-0 z-10"
                  title="Drag to resize crew panel"
                />
                <CrewPanel width={rightPanelWidth} />
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
