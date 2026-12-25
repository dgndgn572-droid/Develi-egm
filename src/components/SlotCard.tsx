import type { DragEvent, PointerEvent } from 'react';
import { ArrowLeftRight, Edit3, User } from 'lucide-react';
import { isSlotFilled } from '../constants/orgStructure';
import type { PersonnelSlot, PhotoRecord } from '../types/org';

interface SlotCardProps {
  slot: PersonnelSlot;
  photo?: PhotoRecord;
  isSelectedForMove: boolean;
  isMoveActive: boolean;
  isSearchMatch: boolean;
  isSearchDimmed: boolean;
  compact?: boolean;
  freeMode?: boolean;
  draggable?: boolean;
  onCardClick: (slot: PersonnelSlot) => void;
  onStartMove: (slot: PersonnelSlot) => void;
  onEditClick: (slot: PersonnelSlot) => void;
  onDragStart?: (slot: PersonnelSlot, e: DragEvent<HTMLDivElement>) => void;
  onDragOver?: (slot: PersonnelSlot, e: DragEvent<HTMLDivElement>) => void;
  onDrop?: (slot: PersonnelSlot, e: DragEvent<HTMLDivElement>) => void;
  onPointerDown?: (slot: PersonnelSlot, e: PointerEvent<HTMLDivElement>) => void;
}

export function SlotCard({
  slot,
  photo,
  isSelectedForMove,
  isMoveActive,
  isSearchMatch,
  isSearchDimmed,
  compact = false,
  freeMode = false,
  draggable = false,
  onCardClick,
  onStartMove,
  onEditClick,
  onDragStart,
  onDragOver,
  onDrop,
  onPointerDown,
}: SlotCardProps) {
  const filled = isSlotFilled(slot);

  let borderClass = filled
    ? 'border-[#B9C6D8] bg-white hover:border-[#0B2545]'
    : 'border-dashed border-[#CFD8E3] bg-[#F9FBFD] hover:border-[#7B92B0] hover:bg-white';

  if (isSelectedForMove) {
    borderClass = 'border-2 border-[#B08D3B] bg-[#FFFBEB] ring-2 ring-[#B08D3B]/30';
  } else if (isMoveActive) {
    borderClass = 'border border-[#133A6A] bg-[#F0F5FB] hover:border-[#B08D3B] hover:bg-[#FFFBEB]';
  } else if (isSearchMatch) {
    borderClass = 'border-2 border-[#0B2545] bg-[#EFF6FF] ring-2 ring-[#0B2545]/20';
  }

  return (
    <div
      draggable={draggable && !freeMode}
      onDragStart={(e) => onDragStart?.(slot, e)}
      onDragOver={(e) => {
        if (!freeMode) {
          e.preventDefault();
          onDragOver?.(slot, e);
        }
      }}
      onDrop={(e) => {
        if (!freeMode) {
          e.preventDefault();
          onDrop?.(slot, e);
        }
      }}
      onPointerDown={(e) => onPointerDown?.(slot, e)}
      onClick={() => onCardClick(slot)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onCardClick(slot);
        }
      }}
      className={`group relative select-none rounded-md border transition-colors duration-150 cursor-pointer print-break-inside-avoid ${borderClass} ${
        isSearchDimmed ? 'opacity-35' : 'opacity-100'
      } ${compact ? 'p-2' : 'p-2.5'} ${freeMode ? 'w-full h-full flex flex-col justify-between touch-none' : ''}`}
      title={
        filled
          ? `${slot.fullName || 'İsimsiz'} (${slot.rank || 'Rütbe yok'} · Sicil: ${slot.badgeNo || '-'})`
          : `Kutu #${slot.slotNumber} — Düzenlemek için tıklayın`
      }
    >
      <div className="flex items-start gap-2 min-w-0">
        {/* Photo Thumbnail */}
        <div
          className={`${
            compact ? 'w-9 h-11' : 'w-11 h-14'
          } shrink-0 rounded-[4px] border border-[#DDE3EC] bg-[#EEF2F6] overflow-hidden flex items-center justify-center`}
        >
          {photo?.dataUrl ? (
            <img
              src={photo.dataUrl}
              alt={slot.fullName || `Kutu ${slot.slotNumber}`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
              draggable={false}
            />
          ) : (
            <User className={`${compact ? 'w-4 h-4' : 'w-5 h-5'} text-[#94A3B8]`} />
          )}
        </div>

        {/* Text Details */}
        <div className="min-w-0 flex-1 flex flex-col justify-center">
          <div className="flex items-center justify-between gap-1 mb-0.5">
            <span className="font-mono text-[10px] font-medium text-[#64748B] tabular-nums">
              #{slot.slotNumber}
            </span>
            {slot.badgeNo && (
              <span className="font-mono text-[10px] font-medium text-[#0B2545] tabular-nums truncate">
                {slot.badgeNo}
              </span>
            )}
          </div>

          <p
            className={`text-[12px] font-bold leading-tight truncate ${
              filled ? 'text-[#0F1E33]' : 'text-[#94A3B8] font-medium'
            }`}
          >
            {slot.fullName || 'Boş Kutu'}
          </p>

          {slot.rank ? (
            <p className="text-[10px] font-medium text-[#334155] truncate mt-0.5">
              {slot.rank}
            </p>
          ) : (
            !filled && (
              <p className="text-[10px] text-[#94A3B8] truncate mt-0.5">
                Tıkla veya taşı
              </p>
            )
          )}

          {slot.roleTitle && (
            <p className="text-[10px] text-[#64748B] truncate mt-0.5">
              {slot.roleTitle}
            </p>
          )}
        </div>
      </div>

      {/* Hover / Touch Quick Actions (hidden on print) */}
      <div
        className="no-print absolute bottom-1 right-1 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity bg-white/95 rounded border border-[#E2E8F0] p-0.5"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => onStartMove(slot)}
          className={`p-1 rounded transition-colors cursor-pointer ${
            isSelectedForMove
              ? 'bg-[#B08D3B] text-white'
              : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0B2545]'
          }`}
          title="Dokun-Taşı (başka kutuyla değiştir)"
          aria-label={`Kutu ${slot.slotNumber} taşı`}
        >
          <ArrowLeftRight className="w-3 h-3" />
        </button>
        <button
          type="button"
          onClick={() => onEditClick(slot)}
          className="p-1 rounded text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0B2545] transition-colors cursor-pointer"
          title="Düzenle"
          aria-label={`Kutu ${slot.slotNumber} düzenle`}
        >
          <Edit3 className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}
