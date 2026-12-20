'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  ReactFlow,
  Controls,
  Background,
  applyNodeChanges,
  applyEdgeChanges,
  Node,
  Edge,
  NodeChange,
  EdgeChange,
  Connection,
  addEdge,
  useReactFlow,
  ReactFlowProvider,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  Network,
  ShieldCheck,
  Boxes,
  Database,
  Server,
  Monitor,
  HardDrive,
  Save,
  Link as LinkIcon,
  X,
  RefreshCw,
  Sparkles,
  Search,
  Maximize2,
  Minimize2,
  Compass,
  Layers,
  HelpCircle,
  Activity,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Info,
  SlidersHorizontal,
  ChevronRight,
  KeyRound,
  RotateCcw,
  Download,
  Plus,
  Trash2,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { useWorkspaceStore } from '../../lib/store';
import ScrollableHeader from '../ui/scrollable-header';
import { ConfirmationDialog } from '../design-system';
import { api } from '../../lib/api';
import { getLayoutedElements } from '../../lib/architecture-layout';
import type {
  ArchitectureComponentStatus,
  ArchitectureViewMode,
  ArchitectureValidationReport,
  ArchitectureDiffResult,
} from '@friday/types';

const NODE_THEMES: Record<string, { border: string; bg: string; text: string; badge: string }> = {
  frontend: { border: '#93C5FD', bg: '#EFF6FF', text: '#111827', badge: '#2563EB' },
  page: { border: '#BAE6FD', bg: '#F0F9FF', text: '#111827', badge: '#0284C7' },
  backend: { border: '#C7D2FE', bg: '#EEF2FF', text: '#111827', badge: '#5B4BDF' },
  module: { border: '#DDD6FE', bg: '#F5F3FF', text: '#111827', badge: '#6C5CE7' },
  api: { border: '#FDE68A', bg: '#FFFBEB', text: '#111827', badge: '#D97706' },
  service: { border: '#DDD6FE', bg: '#F5F3FF', text: '#111827', badge: '#7C3AED' },
  database: { border: '#A7F3D0', bg: '#ECFDF5', text: '#111827', badge: '#059669' },
  entity: { border: '#A7F3D0', bg: '#ECFDF5', text: '#111827', badge: '#10B981' },
  queue: { border: '#FDE68A', bg: '#FFFBEB', text: '#111827', badge: '#D97706' },
  storage: { border: '#A5F3FC', bg: '#ECFEFF', text: '#111827', badge: '#0891B2' },
  auth: { border: '#FECACA', bg: '#FEF2F2', text: '#111827', badge: '#DC2626' },
  default: { border: '#E5E7EB', bg: '#FFFFFF', text: '#111827', badge: '#6B7280' },
};

interface ArchitectureNodeData extends Record<string, unknown> {
  label: string;
  type: string;
  description?: string;
  technology?: string;
  purpose?: string;
  status?: ArchitectureComponentStatus;
  source?: string;
  sourceRequirements?: string[];
  sourceFeatures?: string[];
  sourcePages?: string[];
  sourceFlows?: string[];
  sourceEntities?: string[];
  sourceDecisions?: string[];
  apis?: string[];
  data?: string[];
  reason?: string;
  evidence?: string;
  confidence?: 'HIGH' | 'MEDIUM' | 'LOW';
  assumptions?: string[];
  requirementIdentifier?: string;
  isInspected?: boolean;
  isSecondary?: boolean;
}

type ArchitectureNode = Node<ArchitectureNodeData>;

function ArchitectureCanvas() {
  const { activeBand, setActiveTab } = useWorkspaceStore();
  const reactFlowInstance = useReactFlow();

  // Graph state
  const [allNodes, setAllNodes] = useState<ArchitectureNode[]>([]);
  const [allEdges, setAllEdges] = useState<Edge[]>([]);
  const [nodes, setNodes] = useState<ArchitectureNode[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);

  // Versions and Views
  const [versions, setVersions] = useState<any[]>([]);
  const [currentVersionNumber, setCurrentVersionNumber] = useState<number>(1);
  const [viewMode, setViewMode] = useState<ArchitectureViewMode>('system_overview');
  const [layoutDirection, setLayoutDirection] = useState<'TB' | 'LR'>('TB');

  // Inspector & Context State
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [inspectIsolatedNodeId, setInspectIsolatedNodeId] = useState<string | null>(null);
  const [contextTab, setContextTab] = useState<'overview' | 'why' | 'impact'>('overview');
  const [whyTracingData, setWhyTracingData] = useState<any | null>(null);
  const [impactData, setImpactData] = useState<any | null>(null);
  const [isLoadingWhy, setIsLoadingWhy] = useState(false);
  const [isLoadingImpact, setIsLoadingImpact] = useState(false);

  // Search & Filtering
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [edgeVisibilityMode, setEdgeVisibilityMode] = useState<'all' | 'dependencies' | 'data' | 'api'>('all');
  const [selectedFeatureFlow, setSelectedFeatureFlow] = useState<string | null>(null);

  // Node right-click context menu
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; nodeId: string } | null>(null);

  // Saved Boards popover
  const [isBoardsOpen, setIsBoardsOpen] = useState(false);

  // Status & Health validation
  const [isApproved, setIsApproved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [validationReport, setValidationReport] = useState<ArchitectureValidationReport | null>(null);
  const [isHealthModalOpen, setIsHealthModalOpen] = useState(false);

  // Version Comparison
  const [isComparingVersions, setIsComparingVersions] = useState(false);
  const [diffResult, setDiffResult] = useState<ArchitectureDiffResult | null>(null);

  // Boards
  const [boards, setBoards] = useState<any[]>([]);
  const [activeBoardName, setActiveBoardName] = useState<string | null>(null);
  const [isLibraryOpen, setIsLibraryOpen] = useState(true);
  const [deleteNodeTarget, setDeleteNodeTarget] = useState<ArchitectureNode | null>(null);

  // Requirements for linking
  const [requirements, setRequirements] = useState<any[]>([]);

  // Column Resizing for Inspector
  const [inspectorWidth, setInspectorWidth] = useState(360);
  const isDraggingInspectorRef = useRef(false);
  const dragStartXRef = useRef(0);
  const startWidthRef = useRef(0);

  // Keyboard shortcut listener (Cmd+F for search, Esc for exit inspect)
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setIsSearchOpen(true);
      } else if (e.key === 'Escape') {
        if (inspectIsolatedNodeId) {
          exitInspectMode();
        } else if (isSearchOpen) {
          setIsSearchOpen(false);
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [inspectIsolatedNodeId, isSearchOpen]);

  // Inspector resize logic
  useEffect(() => {
    function handleMouseMove(e: MouseEvent) {
      if (isDraggingInspectorRef.current) {
        const delta = dragStartXRef.current - e.clientX;
        const newWidth = Math.max(260, Math.min(600, startWidthRef.current + delta));
        setInspectorWidth(newWidth);
      }
    }

    function handleMouseUp() {
      if (isDraggingInspectorRef.current) {
        isDraggingInspectorRef.current = false;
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

  function startInspectorResize(e: React.MouseEvent) {
    isDraggingInspectorRef.current = true;
    dragStartXRef.current = e.clientX;
    startWidthRef.current = inspectorWidth;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  }

  useEffect(() => {
    if (!activeBand) return;
    loadArchitecture();
    loadRequirements();
  }, [activeBand]);

  async function loadArchitecture() {
    if (!activeBand) return;
    setIsLoading(true);
    try {
      const arch = await api.get(`/bands/${activeBand.id}/architecture`);
      if (arch) {
        setIsApproved(arch.isApproved || false);
        setVersions(arch.versions || []);
        setBoards(arch.boards || []);

        const targetVer = arch.currentVersion || (arch.versions && arch.versions.length > 0 ? arch.versions[0] : null);
        if (targetVer && targetVer.nodes && targetVer.nodes.length > 0) {
          applyVersionToCanvas(targetVer);
        } else {
          setAllNodes([]);
          setAllEdges([]);
          setNodes([]);
          setEdges([]);
        }
      }
    } catch (err) {
      console.error('Failed to load architecture', err);
    } finally {
      setIsLoading(false);
    }
  }

  async function loadRequirements() {
    if (!activeBand) return;
    try {
      const reqs = await api.get(`/bands/${activeBand.id}/requirements`);
      setRequirements(reqs || []);
    } catch (err) {
      console.error('Failed to load requirements', err);
    }
  }

  // Pure filter: reduce the full node/edge set to what a given View Mode shows.
  // Does NOT re-layout — callers decide whether to run dagre or keep saved positions.
  function filterByViewMode(
    mode: ArchitectureViewMode,
    allN: ArchitectureNode[],
    allE: Edge[],
    feature?: string | null,
  ): { nodes: ArchitectureNode[]; edges: Edge[]; direction: 'TB' | 'LR' } {
    let visibleNodes = allN;
    let direction: 'TB' | 'LR' = 'TB';

    if (mode === 'system_overview') {
      visibleNodes = allN.filter(
        (n) => ['frontend', 'backend', 'database', 'auth'].includes(n.data.type) || n.id === 'node-frontend',
      );
    } else if (mode === 'data_flow') {
      visibleNodes = allN.filter((n) => ['backend', 'database', 'entity', 'queue', 'storage'].includes(n.data.type));
      direction = 'LR';
    } else if (mode === 'feature_flow' && feature) {
      // Nodes directly tied to the feature, plus their immediate neighbours so the
      // behavioural path reads start -> ... -> end.
      const featureNodeIds = new Set(
        allN.filter((n) => (n.data.sourceFeatures || []).includes(feature)).map((n) => n.id),
      );
      const withNeighbors = new Set(featureNodeIds);
      allE.forEach((e) => {
        if (featureNodeIds.has(e.source)) withNeighbors.add(e.target);
        if (featureNodeIds.has(e.target)) withNeighbors.add(e.source);
      });
      visibleNodes = allN.filter((n) => withNeighbors.has(n.id));
    } else {
      // application_flow / default: the full graph
      visibleNodes = allN;
    }

    const visibleIds = new Set(visibleNodes.map((n) => n.id));
    const visibleEdges = allE.filter((e) => visibleIds.has(e.source) && visibleIds.has(e.target));
    return { nodes: visibleNodes, edges: visibleEdges, direction };
  }

  // All distinct features referenced by any architecture component.
  function collectFeatures(): string[] {
    const set = new Set<string>();
    allNodes.forEach((n) => (n.data.sourceFeatures || []).forEach((f) => set.add(f)));
    return Array.from(set).sort();
  }

  // Render the behavioural sub-graph for a single feature (dagre-laid-out).
  function applyFeatureFlow(feature: string | null) {
    const filtered = filterByViewMode('feature_flow', allNodes, allEdges, feature);
    setLayoutDirection('TB');
    const layouted = getLayoutedElements(filtered.nodes, filtered.edges, 'TB');
    setNodes(layouted.nodes);
    setEdges(layouted.edges);
    setTimeout(() => {
      reactFlowInstance.fitView({ padding: 0.2, duration: 300 });
    }, 50);
  }

  function applyVersionToCanvas(targetVer: any) {
    if (!targetVer) return;
    setCurrentVersionNumber(targetVer.versionNumber);

    const mappedNodes: ArchitectureNode[] = (targetVer.nodes || []).map((n: any) => {
      const theme = NODE_THEMES[n.type] || NODE_THEMES.default;
      const data = n.data || {};
      const status: ArchitectureComponentStatus = data.status || 'CONFIRMED';

      return {
        id: n.nodeId,
        position: { x: n.positionX, y: n.positionY },
        data: {
          label: n.label,
          type: n.type,
          description: n.description || '',
          technology: n.technology || '',
          purpose: data.purpose,
          status,
          source: data.source,
          sourceRequirements: data.sourceRequirements || [],
          sourceFeatures: data.sourceFeatures || [],
          sourcePages: data.sourcePages || [],
          sourceFlows: data.sourceFlows || [],
          sourceEntities: data.sourceEntities || [],
          sourceDecisions: data.sourceDecisions || [],
          apis: data.apis || [],
          data: data.data || [],
          reason: data.reason,
          evidence: data.evidence,
          confidence: data.confidence || 'HIGH',
          assumptions: data.assumptions || [],
          requirementIdentifier: data.requirementIdentifier || data.sourceRequirements?.[0],
        },
        style: {
          background: theme.bg,
          border: `1.5px solid ${status === 'UNRESOLVED' ? '#F59E0B' : status === 'AI_SUGGESTED' ? '#6C5CE7' : theme.border}`,
          borderRadius: '14px',
          padding: '14px',
          fontSize: '13px',
          fontWeight: 600,
          width: 240,
          color: theme.text,
          boxShadow: '0 4px 16px rgba(17, 24, 39, 0.06)',
        },
      };
    });

    const mappedEdges: Edge[] = (targetVer.edges || []).map((e: any) => ({
      id: e.edgeId,
      source: e.source,
      target: e.target,
      type: 'default',
      label: e.label || '',
      animated: e.animated ?? true,
      style: { stroke: '#9CA3AF', strokeWidth: 1.5 },
      data: {
        relationshipType: e.relationshipType,
        evidence: e.data?.evidence,
        dataFlow: e.data?.dataFlow,
      },
    }));

    setAllNodes(mappedNodes);
    setAllEdges(mappedEdges);

    // Apply the active View Mode so the canvas matches the selected mode on load/switch.
    const filtered = filterByViewMode(viewMode, mappedNodes, mappedEdges, selectedFeatureFlow);
    setLayoutDirection(filtered.direction);
    setNodes(filtered.nodes);
    setEdges(filtered.edges);

    // Fetch initial validation
    fetchValidation();
  }

  async function fetchValidation() {
    if (!activeBand) return;
    try {
      const report = await api.get(`/bands/${activeBand.id}/architecture/validate`);
      setValidationReport(report);
    } catch (err) {
      console.warn('Could not fetch validation', err);
    }
  }

  // Generate directly from PRD using WEday's Reasoning Engine
  async function handleGenerateFromPrd() {
    if (!activeBand) return;
    setIsGenerating(true);
    setSaveStatus('Reasoning through PRD facts...');
    try {
      const res = await api.post(`/bands/${activeBand.id}/architecture/generate-from-prd`);
      if (res?.version) {
        await loadArchitecture();
        setSaveStatus('Architecture reasoned!');
        setTimeout(() => setSaveStatus(null), 3000);
      }
    } catch (err: any) {
      const msg = err?.message || 'unknown error';
      alert(
        /permission|not a member|unauthorized|forbidden|401|403/i.test(msg)
          ? `You don't have access to this Band's architecture. You must be logged in as a member of the Band ("${activeBand?.name}").\n\nServer said: ${msg}`
          : `Reasoning engine failed: ${msg}`,
      );
      setSaveStatus(null);
    } finally {
      setIsGenerating(false);
    }
  }

  // Automatic Layout using Dagre
  function handleLayout(dir: 'TB' | 'LR' = layoutDirection) {
    setLayoutDirection(dir);
    const layouted = getLayoutedElements(nodes, edges, dir);
    setNodes([...layouted.nodes]);
    setEdges([...layouted.edges]);
    setTimeout(() => {
      reactFlowInstance.fitView({ padding: 0.2, duration: 400 });
    }, 50);
  }

  // Inspect mode: Isolate selected node and its direct 1st-degree connections
  function enterInspectMode(nodeId: string) {
    setInspectIsolatedNodeId(nodeId);
    setSelectedNodeId(nodeId);

    const directNeighbors = new Set<string>([nodeId]);
    allEdges.forEach((e) => {
      if (e.source === nodeId) directNeighbors.add(e.target);
      if (e.target === nodeId) directNeighbors.add(e.source);
    });

    const filteredNodes = allNodes.filter((n) => directNeighbors.has(n.id));
    const filteredEdges = allEdges.filter(
      (e) => directNeighbors.has(e.source) && directNeighbors.has(e.target),
    );

    const layouted = getLayoutedElements(filteredNodes, filteredEdges, 'TB');
    setNodes(layouted.nodes);
    setEdges(layouted.edges);

    setTimeout(() => {
      reactFlowInstance.fitView({ padding: 0.3, duration: 300 });
    }, 50);
  }

  function exitInspectMode() {
    setInspectIsolatedNodeId(null);
    setNodes(allNodes);
    setEdges(allEdges);
    setTimeout(() => {
      reactFlowInstance.fitView({ padding: 0.2, duration: 300 });
    }, 50);
  }

  // Expand Connected Nodes: reveals +1 structural layer
  function handleExpandConnectedNodes() {
    if (!selectedNodeId) return;
    const currentVisibleIds = new Set(nodes.map((n) => n.id));
    const newNeighborIds = new Set<string>();

    allEdges.forEach((e) => {
      if (currentVisibleIds.has(e.source) && !currentVisibleIds.has(e.target)) {
        newNeighborIds.add(e.target);
      }
      if (currentVisibleIds.has(e.target) && !currentVisibleIds.has(e.source)) {
        newNeighborIds.add(e.source);
      }
    });

    if (newNeighborIds.size === 0) {
      alert('All connected components are already revealed.');
      return;
    }

    const combinedNodeIds = new Set([...currentVisibleIds, ...newNeighborIds]);
    const expandedNodes = allNodes.filter((n) => combinedNodeIds.has(n.id));
    const expandedEdges = allEdges.filter(
      (e) => combinedNodeIds.has(e.source) && combinedNodeIds.has(e.target),
    );

    const layouted = getLayoutedElements(expandedNodes, expandedEdges, layoutDirection);
    setNodes(layouted.nodes);
    setEdges(layouted.edges);
  }

  // Tracing "Why does this exist?"
  async function fetchWhyTracing(nodeId: string) {
    if (!activeBand) return;
    setIsLoadingWhy(true);
    try {
      const data = await api.get(`/bands/${activeBand.id}/architecture/nodes/${nodeId}/why`);
      setWhyTracingData(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingWhy(false);
    }
  }

  // "Show Impact" analysis
  async function fetchImpactAnalysis(nodeId: string) {
    if (!activeBand) return;
    setIsLoadingImpact(true);
    try {
      const data = await api.get(`/bands/${activeBand.id}/architecture/nodes/${nodeId}/impact`);
      setImpactData(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingImpact(false);
    }
  }

  // Node selection handler
  function handleSelectNode(nodeId: string | null) {
    setSelectedNodeId(nodeId);
    if (nodeId) {
      if (contextTab === 'why') fetchWhyTracing(nodeId);
      if (contextTab === 'impact') fetchImpactAnalysis(nodeId);
    }
  }

  // Version diff comparison
  async function handleCompareVersions() {
    if (!activeBand || versions.length < 2) return;
    setIsComparingVersions(true);
    try {
      const previousVerNum = versions[1]?.versionNumber || 1;
      const currentVerNum = currentVersionNumber;
      const diff = await api.get(
        `/bands/${activeBand.id}/architecture/compare?from=${previousVerNum}&to=${currentVerNum}`,
      );
      setDiffResult(diff);
    } catch (err) {
      console.error('Failed to compare versions', err);
    }
  }

  // Filter graph by View Mode
  function handleChangeViewMode(mode: ArchitectureViewMode) {
    setViewMode(mode);

    if (mode === 'feature_flow') {
      const features = collectFeatures();
      const first = features[0] || null;
      setSelectedFeatureFlow(first);
      applyFeatureFlow(first);
      return;
    }

    setSelectedFeatureFlow(null);
    const filtered = filterByViewMode(mode, allNodes, allEdges);
    setLayoutDirection(filtered.direction);
    const layouted = getLayoutedElements(filtered.nodes, filtered.edges, filtered.direction);
    setNodes(layouted.nodes);
    setEdges(layouted.edges);

    setTimeout(() => {
      reactFlowInstance.fitView({ padding: 0.2, duration: 300 });
    }, 50);
  }

  // Save current view as a custom Board
  async function handleSaveBoard() {
    if (!activeBand) return;
    const name = prompt('Enter a name for this Architecture Board (e.g., "Authentication Flow", "System Overview"):');
    if (!name?.trim()) return;

    try {
      const saved = await api.post(`/bands/${activeBand.id}/architecture/boards`, {
        name: name.trim(),
        viewMode,
        visibleNodeIds: nodes.map((n) => n.id),
        visibleEdgeIds: edges.map((e) => e.id),
        layoutDirection,
      });
      setBoards([saved, ...boards.filter((b) => b.id !== saved.id)]);
      setActiveBoardName(saved.name);
      setSaveStatus(`Saved board "${saved.name}"`);
      setTimeout(() => setSaveStatus(null), 3000);
    } catch (err: any) {
      alert(`Failed to save board: ${err.message}`);
    }
  }

  // Load a saved Board: restore its view mode, layout direction, and visible node/edge subset.
  function handleLoadBoard(board: any) {
    if (!board) return;
    const mode = (board.viewMode as ArchitectureViewMode) || 'system_overview';
    const dir = board.layoutDirection || 'TB';
    setViewMode(mode);
    setLayoutDirection(dir);
    setActiveBoardName(board.name);
    setIsBoardsOpen(false);

    const nodeIds: string[] = board.visibleNodeIds || [];
    const edgeIds: string[] = board.visibleEdgeIds || [];
    const nodeSet = new Set(nodeIds);
    const edgeSet = new Set(edgeIds);

    let targetNodes = allNodes.filter((n) => nodeSet.size === 0 || nodeSet.has(n.id));
    let targetEdges = allEdges.filter((e) => edgeSet.size === 0 || edgeSet.has(e.id));

    // Guard: if a board's saved IDs no longer exist (the model changed), fall back to the
    // full view-mode filter so the board never renders an empty canvas.
    if (targetNodes.length === 0) {
      const fallback = filterByViewMode(mode, allNodes, allEdges);
      targetNodes = fallback.nodes;
      targetEdges = fallback.edges;
    }

    const layouted = getLayoutedElements(targetNodes, targetEdges, dir);
    setNodes(layouted.nodes);
    setEdges(layouted.edges);
    setSaveStatus(`Loaded board "${board.name}"`);
    setTimeout(() => setSaveStatus(null), 3000);
    setTimeout(() => {
      reactFlowInstance.fitView({ padding: 0.2, duration: 300 });
    }, 50);
  }

  // Delete a saved Board.
  async function handleDeleteBoard(board: any) {
    if (!activeBand || !board) return;
    try {
      await api.delete(`/bands/${activeBand.id}/architecture/boards/${board.id}`);
      setBoards(boards.filter((b) => b.id !== board.id));
      if (activeBoardName === board.name) setActiveBoardName(null);
      setSaveStatus(`Deleted board "${board.name}"`);
      setTimeout(() => setSaveStatus(null), 3000);
    } catch (err: any) {
      alert(`Failed to delete board: ${err.message}`);
    }
  }

  // Persist the current (possibly manually edited) graph as a new architecture version.
  async function handleSaveVersion() {
    if (!activeBand) return;
    setIsSaving(true);
    try {
      await api.post(`/bands/${activeBand.id}/architecture/versions`, {
        changeSummary: 'Manual architecture edit',
        isAiGenerated: false,
        nodes: nodes.map((n) => ({
          nodeId: n.id,
          label: n.data.label,
          type: n.data.type,
          description: n.data.description,
          technology: n.data.technology,
          positionX: n.position.x,
          positionY: n.position.y,
          data: {
            purpose: n.data.purpose,
            status: n.data.status,
            source: n.data.source,
            sourceRequirements: n.data.sourceRequirements,
            sourceFeatures: n.data.sourceFeatures,
            sourcePages: n.data.sourcePages,
            sourceFlows: n.data.sourceFlows,
            sourceEntities: n.data.sourceEntities,
            sourceDecisions: n.data.sourceDecisions,
            apis: n.data.apis,
            data: n.data.data,
            reason: n.data.reason,
            evidence: n.data.evidence,
            confidence: n.data.confidence,
            assumptions: n.data.assumptions,
            requirementIdentifier: n.data.requirementIdentifier,
          },
        })),
        edges: edges.map((e) => ({
          edgeId: e.id,
          source: e.source,
          target: e.target,
          label: (e.label as string) || undefined,
          relationshipType: (e.data as any)?.relationshipType,
          animated: e.animated,
          data: {
            evidence: (e.data as any)?.evidence,
            dataFlow: (e.data as any)?.dataFlow,
          },
        })),
      });
      setSaveStatus('Saved new architecture version');
      setTimeout(() => setSaveStatus(null), 3000);
      await loadArchitecture();
    } catch (err: any) {
      alert(`Failed to save version: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  }

  // Approve the current architecture version.
  async function handleApprove() {
    if (!activeBand) return;
    try {
      await api.post(`/bands/${activeBand.id}/architecture/approve`);
      setIsApproved(true);
      setSaveStatus('Architecture approved');
      setTimeout(() => setSaveStatus(null), 3000);
    } catch (err: any) {
      alert(`Failed to approve: ${err.message}`);
    }
  }

  // Structural search across the architecture (debounced) using the backend index.
  useEffect(() => {
    if (!activeBand || !isSearchOpen) return;
    const q = searchQuery.trim();
    if (!q) return; // Results box is hidden while the query is empty.
    let cancelled = false;
    const timer = setTimeout(async () => {
      if (cancelled) return;
      setIsSearching(true);
      try {
        const results = await api.get(`/bands/${activeBand.id}/architecture/search?q=${encodeURIComponent(q)}`);
        if (!cancelled) setSearchResults(results || []);
      } catch (err) {
        console.warn('Architecture search failed', err);
        if (!cancelled) setSearchResults([]);
      } finally {
        if (!cancelled) setIsSearching(false);
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [activeBand, isSearchOpen, searchQuery]);

  // Select a search result: reveal the full graph, select the node, and centre on it.
  function handleSearchSelect(result: any) {
    if (!result?.nodeId) return;
    if (viewMode !== 'application_flow') {
      setViewMode('application_flow');
      setSelectedFeatureFlow(null);
    }
    setNodes(allNodes);
    setEdges(allEdges);
    setSelectedNodeId(result.nodeId);
    setIsSearchOpen(false);
    const target = allNodes.find((n) => n.id === result.nodeId);
    if (target) {
      reactFlowInstance.setCenter(target.position.x + 120, target.position.y + 45, { zoom: 1.1, duration: 500 });
    }
  }

  // Right-click node context menu
  function handleNodeContextMenu(event: React.MouseEvent, node: ArchitectureNode) {
    event.preventDefault();
    handleSelectNode(node.id);
    setContextMenu({ x: event.clientX, y: event.clientY, nodeId: node.id });
  }

  function closeContextMenu() {
    setContextMenu(null);
  }

  function handleAddLibraryNode(preset: { type: string; label: string; technology: string; purpose: string }) {
    const theme = NODE_THEMES[preset.type] || NODE_THEMES.default;
    const id = `node-${preset.type}-${Date.now().toString(36)}`;
    const idx = allNodes.length;
    const pos = { x: 140 + (idx % 3) * 280, y: 120 + Math.floor(idx / 3) * 140 };
    const newNode: ArchitectureNode = {
      id,
      position: pos,
      data: {
        label: preset.label,
        type: preset.type,
        technology: preset.technology,
        purpose: preset.purpose,
        description: preset.purpose,
        status: 'AI_SUGGESTED',
        source: 'manual',
      },
      style: {
        background: theme.bg,
        border: `1.5px solid ${theme.border}`,
        borderRadius: '14px',
        padding: '14px',
        fontSize: '13px',
        fontWeight: 600,
        width: 240,
        color: theme.text,
        boxShadow: '0 4px 16px rgba(17, 24, 39, 0.06)',
      },
    };
    setAllNodes((prev) => [...prev, newNode]);
    setNodes((prev) => [...prev, newNode]);
    handleSelectNode(id);
  }

  function handleDeleteNodeConfirm() {
    if (!deleteNodeTarget) return;
    const id = deleteNodeTarget.id;
    setAllNodes((prev) => prev.filter((n) => n.id !== id));
    setNodes((prev) => prev.filter((n) => n.id !== id));
    setAllEdges((prev) => prev.filter((e) => e.source !== id && e.target !== id));
    setEdges((prev) => prev.filter((e) => e.source !== id && e.target !== id));
    if (selectedNodeId === id) {
      setSelectedNodeId(null);
    }
    setDeleteNodeTarget(null);
  }

  function handleExportArchitecture() {
    const payload = {
      exportedAt: new Date().toISOString(),
      version: currentVersionNumber,
      viewMode,
      nodes: allNodes.map((n) => ({ id: n.id, position: n.position, data: n.data })),
      edges: allEdges.map((e) => ({ id: e.id, source: e.source, target: e.target, label: e.label })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `weday-architecture-v${currentVersionNumber || 1}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const selectedNode = useMemo(
    () => allNodes.find((n) => n.id === selectedNodeId) || null,
    [allNodes, selectedNodeId],
  );

  // Edge visibility: filter displayed edges by relationship category (visual-only —
  // the underlying relationships are never removed, only how they're shown).
  const displayEdges = useMemo(() => {
    if (edgeVisibilityMode === 'all') return edges;
    const DEPS = ['DEPENDS_ON', 'USES', 'AUTHENTICATES_WITH', 'AFFECTS'];
    const DATA = ['STORES_IN', 'READS_FROM', 'WRITES_TO', 'RECEIVES_FROM'];
    const API = ['CALLS', 'SENDS_TO'];
    return edges.filter((e) => {
      const rt = ((e.data as any)?.relationshipType as string) || '';
      if (edgeVisibilityMode === 'dependencies') return DEPS.includes(rt);
      if (edgeVisibilityMode === 'data') return DATA.includes(rt);
      if (edgeVisibilityMode === 'api') return API.includes(rt);
      return true;
    });
  }, [edges, edgeVisibilityMode]);

  // Distinct features referenced by components (drives the Feature Flow selector).
  const featureList = useMemo(() => collectFeatures(), [allNodes]);

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => setNodes((nds) => applyNodeChanges(changes, nds) as ArchitectureNode[]),
    [],
  );

  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) => setEdges((eds) => applyEdgeChanges(changes, eds)),
    [],
  );

  const onConnect = useCallback(
    (params: Connection) =>
      setEdges((eds) =>
        addEdge(
          {
            ...params,
            animated: true,
            style: { stroke: '#4b5563', strokeWidth: 1.5 },
          },
          eds,
        ),
      ),
    [],
  );

  return (
    <div className="flex-1 flex flex-col h-full bg-[#F5F6FA] overflow-hidden select-none font-sans">
      {/* Top Main Toolbar (Horizontal Slide Bar + Pinned Actions + Close) */}
      <ScrollableHeader
        onClose={() => setActiveTab('overview')}
        closeLabel="Close Architecture workspace"
        pinnedRight={
          <div className="flex items-center gap-1.5">
            {/* Saved Boards (rendered outside overflow track so popover never clips) */}
            <div className="relative">
              <button
                onClick={() => setIsBoardsOpen((o) => !o)}
                className="h-8 px-2.5 rounded-full bg-[#F8F9FC] hover:bg-[#F3F4F6] text-[#4B5563] hover:text-[#111827] border border-[#E5E7EB] text-xs font-medium flex items-center gap-1.5 whitespace-nowrap"
                title="View, load, or manage saved Boards"
              >
                <Bookmark className="w-3.5 h-3.5 text-[#5B4BDF]" />
                <span>Boards</span>
                {boards.length > 0 && (
                  <span className="text-xs text-[#6B7280] tabular-nums">{boards.length}</span>
                )}
              </button>

              {isBoardsOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsBoardsOpen(false)} />
                  <div className="absolute right-0 top-full mt-2 z-50 w-72 bg-white border border-[#E5E7EB] rounded-2xl shadow-xl overflow-hidden">
                    <div className="px-3 py-2 border-b border-[#E5E7EB] flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#111827]">Saved boards</span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={handleSaveBoard}
                          className="text-xs text-[#5B4BDF] hover:underline font-medium"
                          title="Save the current filtered view as a new Board"
                        >
                          + Save view
                        </button>
                        <button
                          onClick={() => setIsBoardsOpen(false)}
                          className="p-1 rounded text-[#6B7280] hover:text-[#111827]"
                          aria-label="Close boards menu"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="max-h-72 overflow-y-auto">
                      {boards.length === 0 ? (
                        <p className="text-xs text-[#6B7280] p-4 text-center">
                          No saved boards yet. Save the current view to create one.
                        </p>
                      ) : (
                        boards.map((b: any) => (
                          <div
                            key={b.id}
                            className={`px-3 py-2 border-b border-[#F3F4F6] flex items-center justify-between gap-2 ${
                              activeBoardName === b.name ? 'bg-[#EEF2FF]' : 'hover:bg-[#F8F9FC]'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-[#111827] truncate">{b.name}</p>
                              <p className="text-xs text-[#6B7280]">
                                {String(b.viewMode || '').replace(/_/g, ' ')} · {b.layoutDirection}
                              </p>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                onClick={() => handleLoadBoard(b)}
                                className="px-2 py-0.5 rounded bg-[#EEF2FF] hover:bg-[#E0E7FF] text-xs font-medium text-[#5B4BDF]"
                              >
                                Load
                              </button>
                              <button
                                onClick={() => handleDeleteBoard(b)}
                                className="px-2 py-0.5 rounded bg-[#FEF2F2] hover:bg-[#FEE2E2] text-xs text-[#DC2626]"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        }
      >
        <div className="flex items-center gap-3">
          {/* Title & Version Selector */}
          <div className="flex items-center gap-2 shrink-0">
            <Network className="w-4 h-4 text-[#6C5CE7]" strokeWidth={1.5} />
            <span className="text-sm font-semibold text-[#111827] whitespace-nowrap">Architecture Studio</span>

            {versions.length > 1 ? (
              <select
                value={currentVersionNumber}
                onChange={(e) => {
                  const targetVer = versions.find((v) => v.versionNumber === Number(e.target.value));
                  if (targetVer) applyVersionToCanvas(targetVer);
                }}
                className="text-xs font-mono px-2 py-1 rounded-full bg-[#F8F9FC] text-[#4B5563] border border-[#E5E7EB] focus:outline-none cursor-pointer"
              >
                {versions.map((v) => (
                  <option key={v.id} value={v.versionNumber}>
                    v{v.versionNumber} ({new Date(v.createdAt).toLocaleDateString()})
                  </option>
                ))}
              </select>
            ) : (
              <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-[#F3F4F6] text-[#4B5563] border border-[#E5E7EB]">
                v{currentVersionNumber}
              </span>
            )}
          </div>

          <span className="text-[#E5E7EB]">|</span>

          {/* View Modes (single-line, never wrapping) */}
          <div className="flex items-center gap-1 bg-[#F3F4F6] p-0.5 rounded-full border border-[#E5E7EB] shrink-0">
            {[
              { id: 'system_overview', label: 'System' },
              { id: 'application_flow', label: 'Full graph' },
              { id: 'data_flow', label: 'Data flow' },
              { id: 'feature_flow', label: 'Feature flow' },
            ].map((m) => (
              <button
                key={m.id}
                onClick={() => handleChangeViewMode(m.id as ArchitectureViewMode)}
                className={`h-7 px-3 rounded-full text-xs font-medium whitespace-nowrap transition-colors duration-150 ${
                  viewMode === m.id ? 'bg-[#6C5CE7] text-white shadow-sm' : 'text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Feature selector (Feature Flow mode only) */}
          {viewMode === 'feature_flow' && featureList.length > 0 && (
            <select
              value={selectedFeatureFlow || ''}
              onChange={(e) => {
                const f = e.target.value || null;
                setSelectedFeatureFlow(f);
                applyFeatureFlow(f);
              }}
              className="text-xs font-mono px-2.5 py-1 rounded-full bg-[#F8F9FC] text-[#4B5563] border border-[#E5E7EB] focus:outline-none cursor-pointer max-w-[190px]"
            >
              {featureList.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          )}

          {/* Edge visibility filter */}
          <div className="flex items-center gap-1.5 shrink-0" title="Edge visibility mode">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#6B7280]" />
            <select
              value={edgeVisibilityMode}
              onChange={(e) => setEdgeVisibilityMode(e.target.value as 'all' | 'dependencies' | 'data' | 'api')}
              className="text-xs font-mono px-2.5 py-1 rounded-full bg-[#F8F9FC] text-[#4B5563] border border-[#E5E7EB] focus:outline-none cursor-pointer"
            >
              <option value="all">All edges</option>
              <option value="dependencies">Dependencies</option>
              <option value="data">Data flow</option>
              <option value="api">API calls</option>
            </select>
          </div>

          {/* Layout & Reflow Controls */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => handleLayout('TB')}
              className="h-7 px-2.5 rounded-full text-xs bg-[#F8F9FC] hover:bg-[#F3F4F6] text-[#4B5563] hover:text-[#111827] border border-[#E5E7EB] whitespace-nowrap"
            >
              Vertical
            </button>
            <button
              onClick={() => handleLayout('LR')}
              className="h-7 px-2.5 rounded-full text-xs bg-[#F8F9FC] hover:bg-[#F3F4F6] text-[#4B5563] hover:text-[#111827] border border-[#E5E7EB] whitespace-nowrap"
            >
              Horizontal
            </button>
            <button
              onClick={() => {
                reactFlowInstance.fitView({ padding: 0.2, duration: 300 });
              }}
              className="h-7 px-2.5 rounded-full text-xs bg-[#F8F9FC] hover:bg-[#F3F4F6] text-[#4B5563] hover:text-[#111827] border border-[#E5E7EB] whitespace-nowrap"
            >
              Fit view
            </button>
          </div>

          {/* Search, Coverage, Diff, Save, Approve, Reason */}
          <div className="flex items-center gap-1.5 shrink-0">
            {saveStatus && (
              <span className="text-xs text-[#16A34A] font-mono whitespace-nowrap">{saveStatus}</span>
            )}

            <button
              onClick={() => setIsSearchOpen(!isSearchOpen)}
              className="h-7 px-2.5 rounded-full bg-[#F8F9FC] hover:bg-[#F3F4F6] text-[#4B5563] hover:text-[#111827] border border-[#E5E7EB] text-xs flex items-center gap-1.5 whitespace-nowrap"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Search</span>
            </button>

            {validationReport && (
              <button
                onClick={() => setIsHealthModalOpen(true)}
                className="h-7 px-2.5 rounded-full bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[#15803D] border border-[#A7F3D0] text-xs font-medium flex items-center gap-1.5 whitespace-nowrap tabular-nums"
              >
                <Activity className="w-3.5 h-3.5 text-[#16A34A]" />
                <span>Coverage {validationReport.requirementCoveragePercentage}%</span>
              </button>
            )}

            {versions.length > 1 && (
              <button
                onClick={handleCompareVersions}
                className="h-7 px-2.5 rounded-full bg-[#F8F9FC] hover:bg-[#F3F4F6] text-[#4B5563] border border-[#E5E7EB] text-xs flex items-center gap-1.5 whitespace-nowrap"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Diff</span>
              </button>
            )}

            <button
              onClick={handleExportArchitecture}
              disabled={allNodes.length === 0}
              className="h-7 px-2.5 rounded-full bg-[#F8F9FC] hover:bg-[#F3F4F6] text-[#4B5563] border border-[#E5E7EB] text-xs flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>

            <button
              onClick={handleSaveVersion}
              disabled={isSaving || nodes.length === 0}
              className="h-7 px-2.5 rounded-full bg-[#F8F9FC] hover:bg-[#F3F4F6] text-[#4B5563] border border-[#E5E7EB] text-xs flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? 'Saving...' : 'Save version'}</span>
            </button>

            {isApproved ? (
              <span className="h-7 px-2.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#16A34A] text-xs font-medium flex items-center gap-1.5 whitespace-nowrap">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Approved</span>
              </span>
            ) : (
              <button
                onClick={handleApprove}
                className="h-7 px-2.5 rounded-full bg-[#F8F9FC] hover:bg-[#ECFDF5] text-[#4B5563] hover:text-[#16A34A] border border-[#E5E7EB] text-xs flex items-center gap-1.5 whitespace-nowrap"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
                <span>Approve</span>
              </button>
            )}

            <button
              onClick={handleGenerateFromPrd}
              disabled={isGenerating}
              className="h-7 px-3.5 rounded-full bg-gradient-to-r from-[#7C6FF6] to-[#5B4BDF] hover:from-[#6C5CE7] hover:to-[#4F3FD9] text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-all duration-150 disabled:opacity-50 shadow-sm shadow-[#6C5CE7]/25"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isGenerating ? 'Reasoning...' : 'Reason from PRD'}</span>
            </button>
          </div>
        </div>
      </ScrollableHeader>

      {/* Inspect Mode Banner */}
      {inspectIsolatedNodeId && (
        <div className="h-9 bg-[#ECFDF5] border-b border-[#A7F3D0] px-4 flex items-center justify-between text-xs text-[#15803D]">
          <div className="flex items-center space-x-2">
            <Compass className="w-4 h-4 text-[#2DBD85] animate-pulse" />
            <span>
              <strong>Inspect Mode Active:</strong> Isolating 1st-degree dependencies of{' '}
              <span className="underline font-medium">{selectedNode?.data.label}</span>
            </span>
          </div>
          <button
            onClick={exitInspectMode}
            className="px-2 py-0.5 rounded bg-white hover:bg-[#F5F6FA] border border-[#A7F3D0] text-[#15803D] text-xs flex items-center space-x-1"
          >
            <span>Exit Inspect (Esc)</span>
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Search Input Bar (Expandable) + Results */}
      {isSearchOpen && (
        <div className="relative p-3 bg-white border-b border-[#E8E8F0] text-xs z-30 shadow-xs">
          <div className="flex items-center space-x-3">
            <Search className="w-4 h-4 text-[#737487]" />
            <input
              type="text"
              placeholder="Search components, technologies, APIs, data entities, or requirement IDs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 bg-transparent border-none text-[#191927] focus:outline-none text-sm placeholder-[#A0A1B2] font-sans"
              autoFocus
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="text-[#737487] hover:text-[#191927]">
                Clear
              </button>
            )}
            <button
              onClick={() => setIsSearchOpen(false)}
              className="px-2.5 py-1 rounded-lg bg-[#F5F6FA] border border-[#E8E8F0] text-[#737487] hover:text-[#191927]"
            >
              Close
            </button>
          </div>

          {isSearching && searchQuery.trim() && <p className="mt-2 pl-7 text-[#737487]">Searching…</p>}

          {!isSearching && searchQuery && (
            <div className="mt-2 border border-[#E8E8F0] rounded-xl bg-white overflow-hidden shadow-sm">
              {searchResults.length === 0 ? (
                <p className="px-3 py-2.5 text-[#737487]">No matches for “{searchQuery}”.</p>
              ) : (
                <div className="max-h-64 overflow-y-auto">
                  {searchResults.map((r: any) => (
                    <button
                      key={r.nodeId}
                      onClick={() => handleSearchSelect(r)}
                      className="w-full text-left px-3 py-2 hover:bg-[#F5F6FA] border-b border-[#E8E8F0] last:border-b-0 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <span className="text-[#191927] font-medium">{r.label}</span>
                        <span className="ml-2 text-xs text-[#6C5CE7] uppercase">{r.type}</span>
                      </div>
                      <span className="text-xs text-[#737487] shrink-0">{r.matchedField}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Main Canvas & Context Panel */}
      <div className="flex-1 flex overflow-hidden relative bg-[#F8F9FC]">
        {/* Left Node Library Panel */}
        <div
          className={`shrink-0 bg-white border-r border-[#E8E8F0] flex flex-col transition-all duration-150 ${
            isLibraryOpen ? 'w-48' : 'w-11'
          }`}
        >
          <div className="h-10 px-2.5 border-b border-[#E8E8F0] flex items-center justify-between">
            {isLibraryOpen && (
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#737487]">
                Node Library
              </span>
            )}
            <button
              type="button"
              onClick={() => setIsLibraryOpen(!isLibraryOpen)}
              title={isLibraryOpen ? 'Collapse Node Library' : 'Expand Node Library'}
              className="p-1 rounded-[7px] text-[#737487] hover:text-[#191927] hover:bg-[#F5F6FA]"
            >
              {isLibraryOpen ? <PanelLeftClose className="w-3.5 h-3.5" /> : <PanelLeftOpen className="w-3.5 h-3.5" />}
            </button>
          </div>
          {isLibraryOpen && (
            <div className="p-2.5 space-y-1.5 overflow-y-auto text-xs">
              {[
                { type: 'frontend', label: 'Frontend UI', technology: 'Next.js / React', purpose: 'Client web interface' },
                { type: 'backend', label: 'Backend Service', technology: 'NestJS / Node', purpose: 'Business logic & REST APIs' },
                { type: 'database', label: 'Database', technology: 'PostgreSQL / Prisma', purpose: 'Persistent relational store' },
                { type: 'api', label: 'API Gateway', technology: 'REST / GraphQL', purpose: 'External HTTP endpoint' },
                { type: 'service', label: 'AI Agent Node', technology: 'WEday Orchestrator', purpose: 'Specialized AI worker' },
                { type: 'auth', label: 'Auth Guard', technology: 'OAuth 2.0 / JWT', purpose: 'Session & RBAC validation' },
              ].map((item) => {
                const theme = NODE_THEMES[item.type] || NODE_THEMES.default;
                return (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => handleAddLibraryNode(item)}
                    className="w-full text-left p-2 rounded-[10px] border border-[#E8E8F0] hover:border-[#6C5CE7]/50 bg-[#F5F6FA]/70 hover:bg-[#F4F1FF] transition-colors flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: theme.badge }} />
                      <span className="font-medium text-[#191927] truncate">{item.label}</span>
                    </div>
                    <Plus className="w-3 h-3 text-[#6C5CE7] shrink-0" />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex-1 relative w-full h-full bg-[#F8F9FC]">
          <ReactFlow
            nodes={nodes}
            edges={displayEdges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={(_, node) => handleSelectNode(node.id)}
            onNodeContextMenu={handleNodeContextMenu}
            onPaneClick={() => {
              handleSelectNode(null);
              closeContextMenu();
            }}
            fitView
            className="bg-[#F8F9FC]"
          >
            <Background color="#CBD5E1" gap={22} size={1} />
            <Controls className="bg-white border border-[#E5E7EB] text-[#4B5563] shadow-sm" />
          </ReactFlow>

          {/* Empty State */}
          {nodes.length === 0 && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6">
              <div className="p-8 rounded-2xl bg-white border border-[#E5E7EB] max-w-lg text-center space-y-4 shadow-sm">
                <div className="w-14 h-14 rounded-2xl bg-[#EEF2FF] border border-[#C7D2FE] text-[#5B4BDF] flex items-center justify-center mx-auto">
                  <Network className="w-7 h-7" />
                </div>
                <div>
                  <h4 className="text-base font-semibold text-[#111827] mb-1">No Architecture Model Synthesized</h4>
                  <p className="text-xs text-[#6B7280] leading-relaxed max-w-md mx-auto">
                    Transform your product requirements into a minimal, traceable, evidence-grounded architecture.
                  </p>
                </div>
                <div className="pt-2 flex items-center justify-center gap-2">
                  <button
                    onClick={handleGenerateFromPrd}
                    disabled={isGenerating}
                    className="px-4 py-2 rounded-full bg-gradient-to-r from-[#7C6FF6] to-[#5B4BDF] hover:from-[#6C5CE7] hover:to-[#4F3FD9] text-white font-semibold text-xs flex items-center space-x-1.5 shadow-sm shadow-[#6C5CE7]/25 transition-all duration-150 disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{isGenerating ? 'Synthesizing...' : 'Reason from PRD'}</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('prd')}
                    className="px-3.5 py-2 rounded-full bg-[#F8F9FC] hover:bg-[#F3F4F6] text-xs font-semibold text-[#111827] border border-[#E5E7EB]"
                  >
                    Open PRD
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Drag Resizer Handle for Inspector */}
        {selectedNode && (
          <div
            onMouseDown={startInspectorResize}
            className="w-1 bg-[#E5E7EB] hover:bg-[#6C5CE7] cursor-col-resize active:bg-[#5B4BDF] transition-colors shrink-0 z-10"
            title="Drag to resize inspector"
          />
        )}

        {/* Context Information Panel (Node Details) */}
        {selectedNode && (
          <div
            style={{ width: `${inspectorWidth}px` }}
            className="border-l border-[#E5E7EB] bg-white flex flex-col shrink-0 overflow-y-auto select-none"
          >
            {/* Header */}
            <div className="p-4 border-b border-[#E5E7EB] flex items-center justify-between">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-semibold uppercase text-[#6C5CE7]">
                    {selectedNode.data.type}
                  </span>
                  {selectedNode.data.status && (
                    <span
                      className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                        selectedNode.data.status === 'CONFIRMED'
                          ? 'bg-[#ECFDF5] text-[#15803D] border border-[#A7F3D0]'
                          : selectedNode.data.status === 'UNRESOLVED'
                          ? 'bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]'
                          : 'bg-[#EEF2FF] text-[#5B4BDF] border border-[#C7D2FE]'
                      }`}
                    >
                      {selectedNode.data.status}
                    </span>
                  )}
                </div>
                <h3 className="text-sm font-semibold text-[#111827] mt-1">{selectedNode.data.label}</h3>
              </div>
              <button
                onClick={() => handleSelectNode(null)}
                className="text-[#6B7280] hover:text-[#111827] text-xs p-1 rounded-md hover:bg-[#F3F4F6]"
              >
                ✕
              </button>
            </div>

            {/* Quick Actions Bar */}
            <div className="px-4 py-2 border-b border-[#E5E7EB] flex items-center space-x-2 bg-[#F8F9FC]">
              <button
                onClick={() => enterInspectMode(selectedNode.id)}
                className="px-2.5 py-1 rounded-full bg-white hover:bg-[#F3F4F6] text-[#374151] border border-[#E5E7EB] text-xs font-medium flex items-center space-x-1"
                title="Isolate this component and direct neighbors"
              >
                <Compass className="w-3 h-3 text-[#16A34A]" />
                <span>Inspect</span>
              </button>
              <button
                onClick={handleExpandConnectedNodes}
                className="px-2.5 py-1 rounded-full bg-white hover:bg-[#F3F4F6] text-[#374151] border border-[#E5E7EB] text-xs font-medium flex items-center space-x-1"
                title="Reveal one additional layer of connected nodes"
              >
                <Layers className="w-3 h-3 text-[#5B4BDF]" />
                <span>+1 Layer</span>
              </button>
            </div>

            {/* Context Panel Tabs */}
            <div className="flex border-b border-[#E5E7EB] bg-[#F8F9FC] text-xs font-semibold">
              <button
                onClick={() => setContextTab('overview')}
                className={`flex-1 py-2.5 text-center border-b-2 transition-colors duration-150 ${
                  contextTab === 'overview'
                    ? 'border-[#6C5CE7] text-[#5B4BDF] bg-white'
                    : 'border-transparent text-[#6B7280] hover:text-[#111827]'
                }`}
              >
                Overview
              </button>
              <button
                onClick={() => {
                  setContextTab('why');
                  fetchWhyTracing(selectedNode.id);
                }}
                className={`flex-1 py-2.5 text-center border-b-2 transition-colors duration-150 ${
                  contextTab === 'why'
                    ? 'border-[#6C5CE7] text-[#5B4BDF] bg-white'
                    : 'border-transparent text-[#6B7280] hover:text-[#111827]'
                }`}
              >
                Why?
              </button>
              <button
                onClick={() => {
                  setContextTab('impact');
                  fetchImpactAnalysis(selectedNode.id);
                }}
                className={`flex-1 py-2.5 text-center border-b-2 transition-colors duration-150 ${
                  contextTab === 'impact'
                    ? 'border-[#6C5CE7] text-[#5B4BDF] bg-white'
                    : 'border-transparent text-[#6B7280] hover:text-[#111827]'
                }`}
              >
                Impact
              </button>
            </div>

            {/* Tab 1: Overview */}
            {contextTab === 'overview' && (
              <div className="p-4 space-y-4 text-xs">
                <div>
                  <label className="text-xs font-medium uppercase text-[#6B7280]">
                    Technology Stack
                  </label>
                  <div className="mt-1 font-mono text-[#111827] bg-[#F8F9FC] p-2.5 rounded-xl border border-[#E5E7EB]">
                    {selectedNode.data.technology || 'Unspecified'}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium uppercase text-[#6B7280]">
                    Description & Purpose
                  </label>
                  <p className="mt-1 text-[#4B5563] leading-relaxed bg-[#F8F9FC] p-2.5 rounded-xl border border-[#E5E7EB]">
                    {selectedNode.data.purpose || selectedNode.data.description || 'No description provided.'}
                  </p>
                </div>

                {selectedNode.data.apis && selectedNode.data.apis.length > 0 && (
                  <div>
                    <label className="text-xs font-medium uppercase text-[#6B7280]">
                      APIs / Endpoints
                    </label>
                    <div className="mt-1 space-y-1">
                      {selectedNode.data.apis.map((api, i) => (
                        <div
                          key={i}
                          className="font-mono text-xs text-[#15803D] bg-[#ECFDF5] px-2.5 py-1 rounded-lg border border-[#A7F3D0]"
                        >
                          {api}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedNode.data.sourceRequirements && selectedNode.data.sourceRequirements.length > 0 && (
                  <div>
                    <label className="text-xs font-medium uppercase text-[#6B7280] flex items-center space-x-1">
                      <LinkIcon className="w-3 h-3" />
                      <span>Linked Requirements</span>
                    </label>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {selectedNode.data.sourceRequirements.map((reqId) => (
                        <button
                          key={reqId}
                          onClick={() => setActiveTab('prd')}
                          className="px-2.5 py-0.5 rounded-full bg-[#EEF2FF] hover:bg-[#E0E7FF] text-[#5B4BDF] text-xs font-medium border border-[#C7D2FE] transition-colors"
                        >
                          {reqId}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setActiveTab('code')}
                    className="flex-1 h-9 rounded-full bg-[#EEF2FF] hover:bg-[#E0E7FF] border border-[#C7D2FE] text-xs font-semibold text-[#5B4BDF] transition-colors flex items-center justify-center gap-1.5"
                  >
                    <span>View Code</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteNodeTarget(selectedNode)}
                    title="Delete node"
                    className="h-9 px-3 rounded-full bg-[#FEF2F2] hover:bg-[#FEE2E2] border border-[#FECACA] text-xs font-semibold text-[#DC2626] flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            )}

            {/* Tab 2: Why Does This Exist? */}
            {contextTab === 'why' && (
              <div className="p-4 space-y-4 text-xs">
                {isLoadingWhy ? (
                  <div className="text-center py-8 text-[#6B7280]">Tracing backward provenance...</div>
                ) : (
                  <>
                    <div className="p-3 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] space-y-2">
                      <div className="font-semibold text-[#15803D] flex items-center space-x-1.5">
                        <HelpCircle className="w-3.5 h-3.5" />
                        <span>Why does this component exist?</span>
                      </div>
                      <p className="text-[#111827] leading-relaxed">
                        {whyTracingData?.why?.reason || selectedNode.data.reason || 'Derived to satisfy core application user flow.'}
                      </p>
                    </div>

                    <div>
                      <label className="text-xs font-medium uppercase text-[#6B7280]">
                        Evidence / Trace Provenance
                      </label>
                      <p className="mt-1 text-[#4B5563] bg-[#F8F9FC] p-2.5 rounded-xl border border-[#E5E7EB]">
                        {whyTracingData?.why?.evidence || selectedNode.data.evidence || 'Ground truth identified from PRD requirements.'}
                      </p>
                    </div>

                    {whyTracingData?.traceChain && (
                      <div className="space-y-2 pt-2 border-t border-[#E5E7EB]">
                        <span className="text-xs font-medium uppercase text-[#6B7280]">
                          Backward Lineage
                        </span>
                        <div className="space-y-1.5">
                          <div className="p-2.5 rounded-xl bg-[#F8F9FC] border border-[#E5E7EB]">
                            <span className="text-xs text-[#6B7280] block">User Need / Specification</span>
                            <span className="text-[#111827] font-medium">{whyTracingData.traceChain.userNeed}</span>
                          </div>
                          <div className="flex justify-center">
                            <ArrowRight className="w-3 h-3 text-[#6B7280] rotate-90" />
                          </div>
                          <div className="p-2.5 rounded-xl bg-[#EEF2FF] border border-[#C7D2FE]">
                            <span className="text-xs text-[#6B7280] block">Architecture Component</span>
                            <span className="text-[#5B4BDF] font-semibold">{selectedNode.data.label}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Tab 3: Impact Analysis */}
            {contextTab === 'impact' && (
              <div className="p-4 space-y-4 text-xs">
                {isLoadingImpact ? (
                  <div className="text-center py-8 text-[#6B7280]">Calculating system impact...</div>
                ) : (
                  <>
                    <div className="p-3 rounded-xl bg-[#F8F9FC] border border-[#E5E7EB] space-y-2">
                      <div className="font-semibold text-[#111827] flex items-center space-x-1.5">
                        <Activity className="w-3.5 h-3.5 text-[#5B4BDF]" />
                        <span>Downstream Dependent Components</span>
                      </div>
                      {impactData?.impact?.dependentComponents && impactData.impact.dependentComponents.length > 0 ? (
                        <div className="space-y-1">
                          {impactData.impact.dependentComponents.map((d: any) => (
                            <div key={d.nodeId} className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E5E7EB] text-[#111827]">
                              {d.label}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[#6B7280] italic">No downstream dependencies.</p>
                      )}
                    </div>

                    <div className="p-3 rounded-xl bg-[#F8F9FC] border border-[#E5E7EB] space-y-2">
                      <span className="font-semibold text-[#111827] block">Affected Requirements</span>
                      {impactData?.impact?.affectedRequirements && impactData.impact.affectedRequirements.length > 0 ? (
                        <div className="space-y-1">
                          {impactData.impact.affectedRequirements.map((r: any) => (
                            <div key={r.id} className="text-[#374151] flex items-center justify-between">
                              <span>
                                {r.identifier} — {r.title}
                              </span>
                              <span className="text-xs text-[#6B7280]">{r.priority}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[#6B7280] italic">No direct requirement bindings.</p>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Validation Health Modal */}
      {isHealthModalOpen && validationReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/40 backdrop-blur-sm p-4">
          <div className="bg-white border border-[#E5E7EB] rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-2xl select-none">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
              <div className="flex items-center space-x-2">
                <Activity className="w-5 h-5 text-[#16A34A]" />
                <h3 className="text-base font-semibold text-[#111827]">Architecture Health & Traceability</h3>
              </div>
              <button onClick={() => setIsHealthModalOpen(false)} className="text-[#6B7280] hover:text-[#111827]">
                ✕
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0]">
                <span className="text-xs font-medium uppercase text-[#6B7280]">Requirement Coverage</span>
                <p className="text-xl font-bold text-[#16A34A] mt-1">
                  {validationReport.requirementCoveragePercentage}%
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#EEF2FF] border border-[#C7D2FE]">
                <span className="text-xs font-medium uppercase text-[#6B7280]">Traceability</span>
                <p className="text-xl font-bold text-[#5B4BDF] mt-1">{validationReport.traceabilityRating}</p>
              </div>
              <div className="p-3 rounded-xl bg-[#FFFBEB] border border-[#FDE68A]">
                <span className="text-xs font-medium uppercase text-[#6B7280]">Unresolved</span>
                <p className="text-xl font-bold text-[#D97706] mt-1">{validationReport.unresolvedComponents}</p>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-semibold uppercase text-[#6B7280]">Architecture Warnings</h4>
              {validationReport.warnings.length === 0 ? (
                <p className="text-xs text-[#15803D] bg-[#ECFDF5] p-2.5 rounded-lg border border-[#A7F3D0]">
                  Zero architecture complexity or traceability warnings detected.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {validationReport.warnings.map((w, idx) => (
                    <div
                      key={idx}
                      className={`p-2.5 rounded-lg text-xs flex items-start space-x-2 border ${
                        w.severity === 'CRITICAL'
                          ? 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
                          : w.severity === 'WARNING'
                          ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]'
                          : 'bg-[#F8F9FC] border-[#E5E7EB] text-[#4B5563]'
                      }`}
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{w.message}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setIsHealthModalOpen(false)}
                className="px-4 py-2 rounded-full bg-[#111827] hover:bg-[#1F2937] text-xs font-semibold text-white"
              >
                Close Report
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Version Comparison Modal */}
      {isComparingVersions && diffResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-[#11141C] border border-[rgba(238,240,245,0.12)] rounded-2xl w-full max-w-xl p-6 space-y-4 shadow-2xl select-none">
            <div className="flex items-center justify-between pb-3 border-b border-[#222]">
              <div className="flex items-center space-x-2">
                <SlidersHorizontal className="w-5 h-5 text-[#A3A9B8]" />
                <h3 className="text-base font-medium text-white">
                  Version Diff (v{diffResult.previousVersionNumber} → v{diffResult.currentVersionNumber})
                </h3>
              </div>
              <button onClick={() => setIsComparingVersions(false)} className="text-[#A3A9B8] hover:text-white">
                ✕
              </button>
            </div>

            <div className="space-y-3 max-h-80 overflow-y-auto text-xs">
              {diffResult.newNodes.length > 0 && (
                <div>
                  <span className="font-medium text-emerald-400 block mb-1">NEW COMPONENTS</span>
                  <div className="space-y-1">
                    {diffResult.newNodes.map((n) => (
                      <div key={n.id} className="p-2 rounded bg-emerald-950/30 border border-emerald-500/30 text-emerald-300">
                        {n.label} ({n.technology})
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {diffResult.modifiedNodes.length > 0 && (
                <div>
                  <span className="font-medium text-amber-400 block mb-1">MODIFIED COMPONENTS</span>
                  <div className="space-y-1">
                    {diffResult.modifiedNodes.map((m) => (
                      <div key={m.current.id} className="p-2 rounded bg-amber-950/30 border border-amber-500/30 text-amber-300">
                        {m.current.label} — Changed fields: {m.diffKeys.join(', ')}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {diffResult.removedNodes.length > 0 && (
                <div>
                  <span className="font-medium text-red-400 block mb-1">REMOVED COMPONENTS</span>
                  <div className="space-y-1">
                    {diffResult.removedNodes.map((r) => (
                      <div key={r.id} className="p-2 rounded bg-red-950/30 border border-red-500/30 text-red-300">
                        {r.label}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {diffResult.affectedNodes.length > 0 && (
                <div>
                  <span className="font-medium text-[#A3A9B8] block mb-1">AFFECTED DEPENDENTS</span>
                  <div className="space-y-1">
                    {diffResult.affectedNodes.map((a) => (
                      <div key={a.node.id} className="p-2 rounded bg-[#1A1E28] border border-[rgba(238,240,245,0.14)] text-[#A3A9B8]">
                        {a.node.label}: {a.reason}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {diffResult.newNodes.length === 0 &&
                diffResult.modifiedNodes.length === 0 &&
                diffResult.removedNodes.length === 0 && (
                  <p className="text-[#7A8296] text-center py-6">No structural changes detected between versions.</p>
                )}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setIsComparingVersions(false)}
                className="px-4 py-2 rounded-xl bg-[#222] hover:bg-[#333] text-xs font-semibold text-white"
              >
                Close Diff
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Node right-click context menu */}
      {contextMenu && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={closeContextMenu}
            onContextMenu={(e) => {
              e.preventDefault();
              closeContextMenu();
            }}
          />
          <div
            className="fixed z-50 w-56 bg-white border border-[#E8E8F0] rounded-xl shadow-lg overflow-hidden py-1"
            style={{ left: contextMenu.x, top: contextMenu.y }}
          >
            <div className="px-3 py-1.5 border-b border-[#E8E8F0]">
              <p className="text-xs font-semibold text-[#191927] truncate">
                {allNodes.find((n) => n.id === contextMenu.nodeId)?.data.label}
              </p>
            </div>
            <button
              onClick={() => {
                enterInspectMode(contextMenu.nodeId);
                closeContextMenu();
              }}
              className="w-full text-left px-3 py-1.5 text-xs text-[#4B5563] hover:bg-[#F5F6FA] hover:text-[#191927] flex items-center space-x-2"
            >
              <Compass className="w-3.5 h-3.5 text-[#2DBD85]" />
              <span>Inspect</span>
            </button>
            <button
              onClick={() => {
                handleExpandConnectedNodes();
                closeContextMenu();
              }}
              className="w-full text-left px-3 py-1.5 text-xs text-[#4B5563] hover:bg-[#F5F6FA] hover:text-[#191927] flex items-center space-x-2"
            >
              <Layers className="w-3.5 h-3.5 text-[#4C91E8]" />
              <span>Expand Connected (+1 Layer)</span>
            </button>
            <button
              onClick={() => {
                setContextTab('impact');
                fetchImpactAnalysis(contextMenu.nodeId);
                closeContextMenu();
              }}
              className="w-full text-left px-3 py-1.5 text-xs text-[#4B5563] hover:bg-[#F5F6FA] hover:text-[#191927] flex items-center space-x-2"
            >
              <Activity className="w-3.5 h-3.5 text-[#6C5CE7]" />
              <span>Show Impact</span>
            </button>
            <button
              onClick={() => {
                setContextTab('why');
                fetchWhyTracing(contextMenu.nodeId);
                closeContextMenu();
              }}
              className="w-full text-left px-3 py-1.5 text-xs text-[#4B5563] hover:bg-[#F5F6FA] hover:text-[#191927] flex items-center space-x-2"
            >
              <HelpCircle className="w-3.5 h-3.5 text-[#2DBD85]" />
              <span>Why Does This Exist?</span>
            </button>
            <button
              onClick={() => {
                setContextTab('overview');
                closeContextMenu();
              }}
              className="w-full text-left px-3 py-1.5 text-xs text-[#4B5563] hover:bg-[#F5F6FA] hover:text-[#191927] flex items-center space-x-2"
            >
              <LinkIcon className="w-3.5 h-3.5 text-[#737487]" />
              <span>View Related Requirements</span>
            </button>
          </div>
        </>
      )}

      <ConfirmationDialog
        open={Boolean(deleteNodeTarget)}
        title="Delete architecture node?"
        description={`This removes "${deleteNodeTarget?.data.label || 'component'}" and its edges from the canvas. Save a version afterwards to persist to history.`}
        confirmLabel="Delete Node"
        destructive
        onConfirm={handleDeleteNodeConfirm}
        onCancel={() => setDeleteNodeTarget(null)}
      />
    </div>
  );
}

export default function ArchitectureView() {
  return (
    <ReactFlowProvider>
      <ArchitectureCanvas />
    </ReactFlowProvider>
  );
}
