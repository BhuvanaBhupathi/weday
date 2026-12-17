'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

interface ScrollableHeaderProps {
  children: React.ReactNode;
  onClose?: () => void;
  closeLabel?: string;
  pinnedRight?: React.ReactNode;
  className?: string;
  heightClass?: string;
}

export default function ScrollableHeader({
  children,
  onClose,
  closeLabel = 'Close module',
  pinnedRight,
  className = '',
  heightClass = 'h-12',
}: ScrollableHeaderProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const checkOverflow = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 4);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    checkOverflow();
    const el = trackRef.current;
    if (!el) return;

    const ro = new ResizeObserver(checkOverflow);
    ro.observe(el);
    if (el.firstElementChild) {
      ro.observe(el.firstElementChild);
    }
    window.addEventListener('resize', checkOverflow);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', checkOverflow);
    };
  }, [checkOverflow, children]);

  function slideBy(delta: number) {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: delta, behavior: 'smooth' });
  }

  function handleWheel(e: React.WheelEvent<HTMLDivElement>) {
    const el = trackRef.current;
    if (!el) return;
    if (el.scrollWidth > el.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      el.scrollLeft += e.deltaY;
    }
  }

  return (
    <div
      className={`${heightClass} border-b border-[rgba(238,240,245,0.08)] bg-[#07080D] flex items-center shrink-0 select-none relative ${className}`}
    >
      {/* Left Slide Button */}
      {canLeft && (
        <button
          type="button"
          onClick={() => slideBy(-220)}
          title="Slide left"
          aria-label="Slide header left"
          className="h-full px-2 border-r border-[rgba(238,240,245,0.08)] bg-[#0B0D14] text-[#A3A9B8] hover:text-[#EEF0F5] hover:bg-[#1A1E28] flex items-center justify-center shrink-0 transition-colors duration-150 z-10"
        >
          <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
        </button>
      )}

      {/* Horizontal Slide Track */}
      <div
        ref={trackRef}
        onScroll={checkOverflow}
        onWheel={handleWheel}
        className="flex-1 min-w-0 h-full overflow-x-auto no-scrollbar flex items-center px-3"
      >
        <div className="flex items-center justify-between gap-4 min-w-max w-full whitespace-nowrap [&>*]:shrink-0">
          {children}
        </div>
      </div>

      {/* Right Slide Button */}
      {canRight && (
        <button
          type="button"
          onClick={() => slideBy(220)}
          title="Slide right"
          aria-label="Slide header right"
          className="h-full px-2 border-l border-[rgba(238,240,245,0.08)] bg-[#0B0D14] text-[#A3A9B8] hover:text-[#EEF0F5] hover:bg-[#1A1E28] flex items-center justify-center shrink-0 transition-colors duration-150 z-10"
        >
          <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
        </button>
      )}

      {/* Pinned Right Actions + Module Close Button */}
      {(pinnedRight || onClose) && (
        <div className="h-full flex items-center gap-1.5 px-2.5 border-l border-[rgba(238,240,245,0.08)] bg-[#07080D] shrink-0 z-10">
          {pinnedRight}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              title={closeLabel}
              aria-label={closeLabel}
              className="w-7 h-7 rounded-md bg-[#11141C] hover:bg-[#1A1E28] border border-[rgba(238,240,245,0.08)] text-[#A3A9B8] hover:text-[#EEF0F5] flex items-center justify-center transition-colors duration-150"
            >
              <X className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
