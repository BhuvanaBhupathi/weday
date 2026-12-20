'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  MarkerType,
  type Node,
  type Edge,
  type NodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { ArrowLeft, GitCompareArrows, Loader2 } from 'lucide-react';
import { api } from '../../lib/api';
import type { CanvasDiff, CanvasSnapshot, DiffItem, DiffMode, VersionCompareResult } from '../../lib/canvas-types';

const MODES: Array<{ id: DiffMode; label: string }> = [
  { id: 'content', label: 'Content' },
  { id: 'structure', label: 'Structure' },
  { id: 'layout', label: 'Layout' },
  { id: 'all', label: 'All' },
];

const STATE_COLORS: Record<string, { border: string; badge: string; label: string }> = {
  ADDED: { border: 'border-[#2DBD85]', badge: 'bg-[#2DBD85]/15 text-[#2DBD85]', label: 'Added' },
  REMOVED: { border: 'border-[#EF6675]', badge: 'bg-[#EF6675]/15 text-[#EF6675]', label: 'Removed' },
  MODIFIED: { border: 'border-[#F3A63B]', badge: 'bg-[#F3A63B]/15 text-[#F3A63B]', label: 'Modified' },
  MOVED: { border: 'border-[#4C91E8]', badge: 'bg-[#4C91E8]/15 text-[#4C91E8]', label: 'Moved' },
  UNCHANGED: { border: 'border-[#E8E8F0]', badge: 'bg-[#F5F6FA] text-[#737487]', label: '' },
};

// Read-only snapshot node for diff panes
function DiffNode({ data }: NodeProps) {
  const state = (data.state as string) || 'UNCHANGED';
  const c = STATE_COLORS[state] || STATE_COLORS.UNCHANGED;
  return (
    <div className={`rounded-lg border bg-white px-3 py-2 min-w-[140px] max-w-[220px] shadow-xs ${c.border}`}>
      <div className="text-xs font-semibold text-[#191927] truncate">{(data.title as string) || (data.type as string)}</div>
      <div className="flex items-center gap-1.5 mt-1">
        <span className="text-xs font-mono uppercase text-[#737487]">{data.type as string}</span>
        {c.label && <span className={`text-xs font-mono px-1 py-px rounded ${c.badge}`}>{c.label}</span>}
      </div>
    </div>
  );
}

const diffNodeTypes = { diff: DiffNode };

function snapshotToFlow(snapshot: CanvasSnapshot, changedIds: Set<string>, stateOf: (id: string) => string) {
  const nodes: Node[] = (snapshot.nodes || []).map((n) => ({
    id: n.id,
    type: 'diff',
    position: { x: n.x, y: n.y },
    data: { title: n.title || n.type, type: n.type, state: stateOf(n.id) },
    draggable: false,
    selectable: false,
    connectable: false,
  }));
  const nodeIds = new Set((snapshot.nodes || []).map((n) => n.id));
  const edges: Edge[] = (snapshot.edges || [])
    .filter((e) => nodeIds.has(e.source) && nodeIds.has(e.target))
    .map((e) => {
      const state = stateOf(e.id);
      return {
        id: e.id,
        source: e.source,
        target: e.target,
        label: e.label || undefined,
        animated: state === 'ADDED',
        style: {
          stroke:
            state === 'ADDED'
              ? '#34d399'
              : state === 'REMOVED'
                ? '#fb7185'
                : state === 'MODIFIED'
                  ? '#fbbf24'
                  : '#3f3f46',
        },
        markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14 },
        data: {},
      } as Edge;
    });
  return { nodes, edges };
}

function DiffPane({ title, snapshot, diff, side }: { title: string; snapshot: CanvasSnapshot; diff: CanvasDiff; side: 'base' | 'next' }) {
  const { nodes, edges } = useMemo(() => {
    const changedIds = new Set(diff.items.map((i) => i.targetId));
    const stateOf = (id: string): string => {
      // base side: items present in base; next side: present in next
      const item = diff.items.find((i) => i.targetId === id);
      if (!item) return 'UNCHANGED';
      if (side === 'base') {
        if (item.changeType === 'REMOVED' || item.changeType === 'MOVED' || item.changeType === 'MODIFIED')
          return item.changeType;
        return 'UNCHANGED';
      }
      if (item.changeType === 'ADDED' || item.changeType === 'MOVED' || item.changeType === 'MODIFIED')
        return item.changeType;
      return 'UNCHANGED';
    };
    return snapshotToFlow(snapshot, changedIds, stateOf);
  }, [snapshot, diff, side]);

  return (
    <div className="flex-1 min-w-0 flex flex-col border border-[#E8E8F0] rounded-xl overflow-hidden bg-[#F5F6FA]">
      <div className="h-8 px-3 flex items-center justify-between bg-white border-b border-[#E8E8F0] shrink-0">
        <span className="text-xs font-mono uppercase text-[#737487] truncate">{title}</span>
        <span className="text-xs text-[#A0A1B2] font-mono">
          {(snapshot.nodes || []).length} nodes
        </span>
      </div>
      <div className="flex-1 min-h-0">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={diffNodeTypes}
          fitView
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={false}
          minZoom={0.2}
          maxZoom={2}
          proOptions={{ hideAttribution: true }}
          className="bg-[#0B0D14]"
        >
          <Background variant={BackgroundVariant.Dots} color="#1a1a1a" gap={20} size={1} />
        </ReactFlow>
      </div>
    </div>
  );
}

interface VersionDiffViewProps {
  bandId: string;
  versionId: string;
  onClose: () => void;
}

export default function VersionDiffView({ bandId, versionId, onClose }: VersionDiffViewProps) {
  const [result, setResult] = useState<VersionCompareResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<DiffMode>('all');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .get<VersionCompareResult>(`/bands/${bandId}/canvas/versions/${versionId}/compare?other=current`)
      .then((res) => !cancelled && setResult(res))
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [bandId, versionId]);

  const items: DiffItem[] = useMemo(() => {
    if (!result) return [];
    if (mode === 'all') return result.diff.items;
    return result.diff.items.filter((i) => i.bucket === mode);
  }, [result, mode]);

  if (loading) {
    return (
      <div className="absolute inset-0 z-30 bg-[#F5F6FA] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-5 h-5 text-[#6C5CE7] animate-spin" />
        <span className="text-xs text-[#737487]">Computing visual diff…</span>
      </div>
    );
  }

  if (error || !result) {
    return (
      <div className="absolute inset-0 z-30 bg-[#F5F6FA] flex flex-col items-center justify-center gap-3 p-6">
        <GitCompareArrows className="w-6 h-6 text-[#737487]" />
        <p className="text-sm text-[#191927] font-medium">Version comparison unavailable</p>
        <p className="text-xs text-[#737487] max-w-sm text-center">{error}</p>
        <button
          onClick={onClose}
          className="mt-2 px-4 py-1.5 rounded-lg bg-white hover:bg-[#F5F6FA] text-xs text-[#191927] border border-[#E8E8F0]"
        >
          Back to canvas
        </button>
      </div>
    );
  }

  const { diff } = result;

  return (
    <div className="absolute inset-0 z-30 bg-[#F5F6FA] flex flex-col animate-fade-in">
      {/* Header */}
      <div className="h-11 border-b border-[#E8E8F0] bg-white px-3.5 flex items-center gap-3 shrink-0">
        <button
          onClick={onClose}
          className="flex items-center gap-1.5 px-2.5 h-7 rounded-md bg-[#F5F6FA] hover:bg-[#EEEAFE] text-xs text-[#191927] border border-[#E8E8F0] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Canvas
        </button>
        <div className="flex items-center gap-2 min-w-0">
          <GitCompareArrows className="w-4 h-4 text-[#6C5CE7] shrink-0" />
          <span className="text-xs font-medium text-[#191927] truncate">Version comparison</span>
          <span className="text-xs font-mono text-[#737487] truncate hidden md:inline">
            {result.base.label} → {result.next.label}
          </span>
        </div>
        <div className="ml-auto flex items-center gap-1">
          {MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => setMode(m.id)}
              className={`px-2.5 h-7 rounded-md text-xs font-medium transition-colors ${
                mode === m.id
                  ? 'bg-[#EEEAFE] text-[#6C5CE7] border border-[#8B7CF6]/40'
                  : 'text-[#737487] hover:text-[#191927] border border-transparent hover:bg-[#F5F6FA]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Panes + change list */}
      <div className="flex-1 min-h-0 flex gap-2 p-2">
        <DiffPane title={result.base.label} snapshot={result.base.snapshot} diff={diff} side="base" />
        <DiffPane title={result.next.label} snapshot={result.next.snapshot} diff={diff} side="next" />
        <div className="w-64 shrink-0 border border-[#E8E8F0] rounded-xl bg-white flex flex-col overflow-hidden">
          <div className="h-8 px-3 flex items-center justify-between bg-[#F5F6FA] border-b border-[#E8E8F0]">
            <span className="text-xs font-mono uppercase text-[#737487]">Changes</span>
            <div className="flex items-center gap-1.5 text-xs font-mono">
              <span className="text-[#2DBD85]">+{diff.counts.ADDED}</span>
              <span className="text-[#EF6675]">−{diff.counts.REMOVED}</span>
              <span className="text-[#F3A63B]">~{diff.counts.MODIFIED}</span>
              <span className="text-[#4C91E8]">↔{diff.counts.MOVED}</span>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {items.length === 0 ? (
              <p className="text-xs text-[#737487] px-2 py-3">No {mode !== 'all' ? mode : ''} changes.</p>
            ) : (
              items.map((item, idx) => (
                <div
                  key={idx}
                  className="px-2 py-1.5 rounded-md bg-[#F5F6FA] border border-[#E8E8F0] flex items-start gap-2"
                >
                  <span
                    className={`shrink-0 mt-0.5 text-xs font-mono w-3 text-center ${
                      item.changeType === 'ADDED'
                        ? 'text-emerald-300'
                        : item.changeType === 'REMOVED'
                          ? 'text-rose-300'
                          : item.changeType === 'MOVED'
                            ? 'text-sky-300'
                            : 'text-amber-300'
                    }`}
                  >
                    {item.changeType === 'ADDED' ? '+' : item.changeType === 'REMOVED' ? '−' : item.changeType === 'MOVED' ? '↔' : '~'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-[#EEF0F5] truncate">{item.targetLabel}</span>
                      <span className="text-[8px] font-mono uppercase text-[#7A8296] shrink-0">
                        {item.targetType}
                      </span>
                    </div>
                    {renderChangeDetail(item)}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function renderChangeDetail(item: DiffItem): React.ReactNode {
  const d = item.detail || {};
  if (item.changeType === 'MOVED') {
    return (
      <div className="text-xs font-mono text-[#7A8296] mt-0.5">
        ({Math.round((d.movedFrom as any)?.x ?? 0)}, {Math.round((d.movedFrom as any)?.y ?? 0)}) → (
        {Math.round((d.movedTo as any)?.x ?? 0)}, {Math.round((d.movedTo as any)?.y ?? 0)})
      </div>
    );
  }
  if (item.changeType === 'MODIFIED' && Array.isArray(d.fields)) {
    const fields: string[] = d.fields;
    let fromTo: React.ReactNode = null;
    const first = fields.find((f) => f !== 'data' && f !== 'sourceRef');
    if (first) {
      fromTo = (
        <span className="text-[#7A8296]">
          {String(d[`${first}From`] ?? '').substring(0, 40)}
          {d[`${first}To`] !== undefined && (
            <>
              {' → '}
              <span className="text-[#A3A9B8]">{String(d[`${first}To`] ?? '').substring(0, 40)}</span>
            </>
          )}
        </span>
      );
    }
    return (
      <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
        <span className="text-xs font-mono text-[#7A8296] uppercase shrink-0">{fields.join(', ')}</span>
        {fromTo && <span className="text-xs truncate">{fromTo}</span>}
        {d.movedTo && (
          <span className="text-xs font-mono text-sky-400/70 shrink-0">+ moved</span>
        )}
      </div>
    );
  }
  if (item.targetType === 'EDGE' && d.source) {
    return (
      <div className="text-xs font-mono text-[#7A8296] mt-0.5 truncate">
        {String(d.source)} → {String(d.target)}
      </div>
    );
  }
  return null;
}
