'use client';

import React, { useState } from 'react';
import {
  Box,
  CheckSquare,
  ChevronDown,
  Cpu,
  FileText,
  ImageUp,
  Type as TypeIcon,
  Workflow,
} from 'lucide-react';
import type { CanvasNodeType } from '../../lib/canvas-types';
import { FLOW_TEMPLATES } from './flowchart-templates';

const MIME = 'application/friday-canvas';

export function setDragPayload(e: React.DragEvent, payload: Record<string, any>) {
  e.dataTransfer.setData(MIME, JSON.stringify(payload));
  e.dataTransfer.effectAllowed = 'copy';
}

export function getDragPayload(e: React.DragEvent): Record<string, any> | null {
  try {
    const raw = e.dataTransfer.getData(MIME);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

interface ToolbarItemProps {
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
  onDragStart?: (e: React.DragEvent) => void;
  active?: boolean;
  accent?: string;
}

function ToolbarItem({ icon, label, onClick, onDragStart, active }: ToolbarItemProps) {
  return (
    <button
      draggable={!!onDragStart}
      onDragStart={onDragStart}
      onClick={onClick}
      title={label}
      className={`group relative flex items-center gap-1.5 px-2.5 h-8 rounded-lg text-xs font-medium transition-colors duration-150 cursor-grab active:cursor-grabbing ${
        active
          ? 'bg-[#1A1E28] text-[#EEF0F5]'
          : 'text-[#A3A9B8] hover:text-[#EEF0F5] hover:bg-[#1A1E28]/60'
      }`}
    >
      <span className="shrink-0 text-[#7A8296] group-hover:text-[#EEF0F5]">{icon}</span>
      <span className="hidden sm:inline whitespace-nowrap">{label}</span>
      <span className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 px-2 py-1 rounded-md bg-[#11141C] border border-[rgba(238,240,245,0.1)] text-xs text-[#EEF0F5] whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-150 z-50 shadow-lg">
        {label}
      </span>
    </button>
  );
}

interface CanvasToolbarProps {
  onCreateAtCenter: (type: CanvasNodeType) => void;
  onGenerateArchitecture: () => void;
  onPlaceTemplate: (templateId: string) => void;
}

export default function CanvasToolbar({
  onCreateAtCenter,
  onGenerateArchitecture,
  onPlaceTemplate,
}: CanvasToolbarProps) {
  const [flowMenuOpen, setFlowMenuOpen] = useState(false);

  return (
    <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 select-none">
      {flowMenuOpen && (
        <div className="absolute bottom-11 left-1/2 -translate-x-1/2 w-64 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.1)] shadow-2xl overflow-hidden animate-fade-in">
          <div className="px-3 py-2 border-b border-[rgba(238,240,245,0.08)] text-xs font-medium text-[#7A8296]">
            Flowchart templates
          </div>
          {FLOW_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              draggable
              onDragStart={(e) => setDragPayload(e, { kind: 'template', id: tpl.id })}
              onClick={() => {
                onPlaceTemplate(tpl.id);
                setFlowMenuOpen(false);
              }}
              className="w-full text-left px-3 py-2 hover:bg-[#1A1E28] transition-colors duration-150 cursor-grab active:cursor-grabbing"
              title={`${tpl.description} — click to place at center, or drag onto the canvas`}
            >
              <div className="text-xs font-medium text-[#EEF0F5]">{tpl.name}</div>
              <div className="text-xs text-[#7A8296] truncate">{tpl.description}</div>
            </button>
          ))}
        </div>
      )}
      <div className="flex items-center gap-0.5 rounded-xl bg-[#11141C]/95 backdrop-blur-md border border-[rgba(238,240,245,0.1)] shadow-2xl px-1.5 py-1">
        <ToolbarItem
          icon={<Cpu className="w-4 h-4" strokeWidth={1.5} />}
          label="Ask AI"
          onClick={() => onCreateAtCenter('GEMINI')}
          onDragStart={(e) => setDragPayload(e, { kind: 'node', type: 'GEMINI' })}
        />
        <div className="w-px h-5 bg-[rgba(238,240,245,0.08)] mx-0.5" />
        <ToolbarItem
          icon={<FileText className="w-4 h-4" strokeWidth={1.5} />}
          label="PRD"
          onClick={() => onCreateAtCenter('PRD')}
          onDragStart={(e) => setDragPayload(e, { kind: 'node', type: 'PRD' })}
        />
        <ToolbarItem
          icon={<Box className="w-4 h-4" strokeWidth={1.5} />}
          label="Architecture"
          onClick={onGenerateArchitecture}
        />
        <div className="relative">
          <ToolbarItem
            icon={<Workflow className="w-4 h-4" strokeWidth={1.5} />}
            label="Flow"
            active={flowMenuOpen}
            onClick={() => setFlowMenuOpen((v) => !v)}
          />
          {flowMenuOpen && (
            <button
              className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#1A1E28] border border-[rgba(238,240,245,0.12)] text-[#A3A9B8] flex items-center justify-center"
              onClick={() => setFlowMenuOpen(false)}
            >
              <ChevronDown className="w-3 h-3" strokeWidth={1.5} />
            </button>
          )}
        </div>
        <div className="w-px h-5 bg-[rgba(238,240,245,0.08)] mx-0.5" />
        <ToolbarItem
          icon={<TypeIcon className="w-4 h-4" strokeWidth={1.5} />}
          label="Text"
          onClick={() => onCreateAtCenter('TEXT')}
          onDragStart={(e) => setDragPayload(e, { kind: 'node', type: 'TEXT' })}
        />
        <ToolbarItem
          icon={<CheckSquare className="w-4 h-4" strokeWidth={1.5} />}
          label="Checklist"
          onClick={() => onCreateAtCenter('CHECKLIST')}
          onDragStart={(e) => setDragPayload(e, { kind: 'node', type: 'CHECKLIST' })}
        />
        <ToolbarItem
          icon={<ImageUp className="w-4 h-4" />}
          label="Upload"
          onClick={() => onCreateAtCenter('IMAGE')}
          onDragStart={(e) => setDragPayload(e, { kind: 'node', type: 'IMAGE' })}
        />
      </div>
    </div>
  );
}
