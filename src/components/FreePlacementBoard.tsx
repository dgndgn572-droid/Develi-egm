import type { PointerEvent as ReactPointerEvent } from 'react';
import { useMemo, useRef, useState } from 'react';
import { Grid3X3, LayoutTemplate, ZoomIn, ZoomOut } from 'lucide-react';
import {
  buildAutoFreeLayout,
  FREE_CANVAS_HEIGHT,
  FREE_CANVAS_WIDTH,
  FREE_CARD_HEIGHT,
  FREE_CARD_WIDTH,
  POOL_SECTION_ID,
} from '../constants/orgStructure';
import type { PersonnelSlot, PhotoRecord } from '../types/org';
import { slotMatchesQuery } from '../utils/image';
import { ChartHeader } from './ChartHeader';
import { SlotCard } from './SlotCard';

interface FreePlacementBoardProps {
  slots: PersonnelSlot[];
  photos: Record<string, PhotoRecord>;
  leftCrestUrl: string;
  rightCrestUrl: string;
  searchQuery: string;
  movingSlotId: string | null;
  onCardClick: (slot: PersonnelSlot) => void;
  onStartMove: (slot: PersonnelSlot) => void;
  onEditClick: (slot: PersonnelSlot) => void;
  onMovePositionCommit: (slotId: string, x: number, y: number) => void;
  onAutoArrange: () => void;
}

interface DragState {
  slotId: string;
  startClientX: number;
  startClientY: number;
  originX: number;
  originY: number;
  currentX: number;
  currentY: number;
  moved: boolean;
}

export function FreePlacementBoard({
  slots,
  photos,
  leftCrestUrl,
  rightCrestUrl,
  searchQuery,
  movingSlotId,
  onCardClick,
  onStartMove,
  onEditClick,
  onMovePositionCommit,
  onAutoArrange,
}: FreePlacementBoardProps) {
  const [zoom, setZoom] = useState(0.85);
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [showGuides, setShowGuides] = useState(true);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const suppressClickRef = useRef(false);

  const { headers } = useMemo(() => buildAutoFreeLayout(), []);
  const boardSlots = useMemo(
    () => slots.filter((s) => s.sectionId !== POOL_SECTION_ID),
    [slots]
  );

  const hasQuery = searchQuery.trim().length > 0;

  const snap = (val: number) => (snapToGrid ? Math.round(val / 14) * 14 : Math.round(val));

  const handlePointerDown = (slot: PersonnelSlot, e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (movingSlotId) return; // Tap-to-move mode overrides dragging

    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);
    suppressClickRef.current = false;
    setDragState({
      slotId: slot.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX: slot.freeX,
      originY: slot.freeY,
      currentX: slot.freeX,
      currentY: slot.freeY,
      moved: false,
    });
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragState) return;
    const dx = (e.clientX - dragState.startClientX) / zoom;
    const dy = (e.clientY - dragState.startClientY) / zoom;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      suppressClickRef.current = true;
    }
    const nextX = Math.max(0, Math.min(FREE_CANVAS_WIDTH - FREE_CARD_WIDTH, snap(dragState.originX + dx)));
    const nextY = Math.max(0, Math.min(FREE_CANVAS_HEIGHT - FREE_CARD_HEIGHT, snap(dragState.originY + dy)));
    setDragState((prev) =>
      prev ? { ...prev, currentX: nextX, currentY: nextY, moved: Math.abs(dx) > 4 || Math.abs(dy) > 4 } : null
    );
  };

  const handlePointerUp = () => {
    if (!dragState) return;
    if (dragState.moved) {
      onMovePositionCommit(dragState.slotId, dragState.currentX, dragState.currentY);
    }
    setDragState(null);
  };

  const safeCardClick = (slot: PersonnelSlot) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    onCardClick(slot);
  };

  return (
    <div className="print-sheet bg-white border border-[#DDE3EC] rounded-lg overflow-hidden flex flex-col">
      <ChartHeader leftCrestUrl={leftCrestUrl} rightCrestUrl={rightCrestUrl} compact />

      {/* Free Placement Controls Strip */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-[#F8FAFC] border-b border-[#E2E8F0]">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569]">
          <span className="font-medium">
            Kartları sürükleyerek serbestçe konumlandırın
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSnapToGrid((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded border transition-colors cursor-pointer whitespace-nowrap ${
              snapToGrid
                ? 'bg-[#0B2545] text-white border-[#0B2545]'
                : 'bg-white text-[#334155] border-[#CBD5E1] hover:bg-[#F1F5F9]'
            }`}
          >
            <Grid3X3 className="w-3.5 h-3.5" />
            Izgara
          </button>

          <button
            type="button"
            onClick={() => setShowGuides((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded border transition-colors cursor-pointer whitespace-nowrap ${
              showGuides
                ? 'bg-[#0B2545] text-white border-[#0B2545]'
                : 'bg-white text-[#334155] border-[#CBD5E1] hover:bg-[#F1F5F9]'
            }`}
          >
            Çerçeveler
          </button>

          <button
            type="button"
            onClick={onAutoArrange}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-[#334155] bg-white border border-[#CBD5E1] rounded hover:bg-[#F1F5F9] transition-colors cursor-pointer whitespace-nowrap"
          >
            <LayoutTemplate className="w-3.5 h-3.5" />
            Otomatik Hizala
          </button>

          <div className="flex items-center border border-[#CBD5E1] rounded overflow-hidden bg-white">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.1).toFixed(2))))}
              className="p-1.5 text-[#334155] hover:bg-[#F1F5F9] cursor-pointer"
              aria-label="Uzaklaştır"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-[11px] font-mono font-semibold text-[#0F1E33] tabular-nums border-x border-[#E2E8F0]">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.25, Number((z + 0.1).toFixed(2))))}
              className="p-1.5 text-[#334155] hover:bg-[#F1F5F9] cursor-pointer"
              aria-label="Yakınlaştır"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable Free Placement Canvas */}
      <div
        className="overflow-auto bg-[#EDF1F6] p-4 flex-1 print-only-full"
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <div
          style={{
            width: `${FREE_CANVAS_WIDTH * zoom}px`,
            height: `${FREE_CANVAS_HEIGHT * zoom}px`,
          }}
          className="relative mx-auto"
        >
          <div
            className="free-canvas-grid relative border border-[#CBD5E1] rounded-md shadow-sm origin-top-left"
            style={{
              width: `${FREE_CANVAS_WIDTH}px`,
              height: `${FREE_CANVAS_HEIGHT}px`,
              transform: `scale(${zoom})`,
            }}
          >
            {/* Optional Unit Guide Frames */}
            {showGuides &&
              headers.map((box) => (
                <div
                  key={box.id}
                  style={{
                    left: `${box.x}px`,
                    top: `${box.y}px`,
                    width: `${box.width}px`,
                    height: `${box.height}px`,
                  }}
                  className="absolute rounded-md border border-[#CBD5E1] bg-white/75 pointer-events-none overflow-hidden"
                >
                  <div className="bg-[#0B2545] text-white px-2.5 py-1 text-[11px] font-bold truncate">
                    {box.label}
                  </div>
                </div>
              ))}

            {/* Draggable Personnel Cards */}
            {boardSlots.map((slot) => {
              const isDraggingThis = dragState?.slotId === slot.id;
              const x = isDraggingThis ? dragState.currentX : slot.freeX;
              const y = isDraggingThis ? dragState.currentY : slot.freeY;
              const match = hasQuery && slotMatchesQuery(slot, searchQuery);

              return (
                <div
                  key={slot.id}
                  style={{
                    left: `${x}px`,
                    top: `${y}px`,
                    width: `${FREE_CARD_WIDTH}px`,
                    height: `${FREE_CARD_HEIGHT}px`,
                    zIndex: isDraggingThis ? 40 : movingSlotId === slot.id ? 30 : 10,
                  }}
                  className={`absolute ${isDraggingThis ? 'shadow-lg cursor-grabbing' : 'cursor-grab'}`}
                >
                  <SlotCard
                    slot={slot}
                    photo={photos[slot.id]}
                    compact
                    freeMode
                    isSelectedForMove={movingSlotId === slot.id}
                    isMoveActive={Boolean(movingSlotId && movingSlotId !== slot.id)}
                    isSearchMatch={match}
                    isSearchDimmed={hasQuery && !match}
                    onCardClick={safeCardClick}
                    onStartMove={onStartMove}
                    onEditClick={onEditClick}
                    onPointerDown={handlePointerDown}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
