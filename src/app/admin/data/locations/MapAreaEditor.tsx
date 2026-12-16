"use client";

import { useRef, useState } from "react";

export default function MapAreaEditor({
  imageUrl,
  x,
  y,
  width,
  height,
  onChange,
}: {
  imageUrl: string;
  x: number; // percent
  y: number; // percent
  width: number; // percent
  height: number; // percent
  onChange: (v: { x: number; y: number; width: number; height: number }) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState<null | { type: 'move' | 'resize'; startX: number; startY: number; startRect: { x: number; y: number; w: number; h: number } }>(null);

  const clamp = (val: number, min: number, max: number) => Math.max(min, Math.min(max, val));

  const onMouseDown = (e: React.MouseEvent, type: 'move' | 'resize') => {
    e.preventDefault();
    setDragging({
      type,
      startX: e.clientX,
      startY: e.clientY,
      startRect: { x, y, w: width, h: height },
    });
  };

  const onMouseMove = (e: React.MouseEvent) => {
    if (!dragging) return;
    const dxPx = e.clientX - dragging.startX;
    const dyPx = e.clientY - dragging.startY;
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dxPct = (dxPx / rect.width) * 100;
    const dyPct = (dyPx / rect.height) * 100;

    if (dragging.type === 'move') {
      const nx = clamp(dragging.startRect.x + dxPct, 0, 100 - dragging.startRect.w);
      const ny = clamp(dragging.startRect.y + dyPct, 0, 100 - dragging.startRect.h);
      onChange({ x: nx, y: ny, width, height });
    } else {
      const nw = clamp(dragging.startRect.w + dxPct, 2, 100 - dragging.startRect.x);
      const nh = clamp(dragging.startRect.h + dyPct, 2, 100 - dragging.startRect.y);
      onChange({ x, y, width: nw, height: nh });
    }
  };

  const onMouseUp = () => setDragging(null);

  return (
    <div
      className="relative w-full max-w-140 select-none"
      ref={containerRef}
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      onMouseLeave={onMouseUp}
    >
      {/* Map image */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={imageUrl} alt="Map" className="w-full h-auto block border border-grim-line-2" />

      {/* Hover area rect */}
      <div
        className="absolute border-2 border-grim-ember bg-grim-ember/12 cursor-move"
        style={{
          left: `${x}%`,
          top: `${y}%`,
          width: `${width}%`,
          height: `${height}%`,
        }}
        onMouseDown={(e) => onMouseDown(e, 'move')}
      >
        {/* Resize handle */}
        <div
          className="absolute right-0 bottom-0 w-3.5 h-3.5 bg-grim-ember cursor-se-resize"
          style={{ transform: "translate(50%, 50%)" }}
          onMouseDown={(e) => onMouseDown(e, 'resize')}
        />
      </div>

      <div className="grim-mono text-sm text-grim-ink-4 mt-2 tracking-widest">
        Drag the rectangle to reposition. Drag the corner handle to resize.
      </div>
    </div>
  );
}
