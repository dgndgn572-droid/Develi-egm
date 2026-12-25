import type { DragEvent } from 'react';
import { useState } from 'react';
import { Search, X } from 'lucide-react';
import { isSlotFilled, POOL_CAPACITY, POOL_SECTION_ID } from '../constants/orgStructure';
import type { PersonnelSlot, PhotoRecord } from '../types/org';
import { slotMatchesQuery } from '../utils/image';
import { SlotCard } from './SlotCard';

interface PoolSidebarProps {
  poolSlots: PersonnelSlot[];
  photos: Record<string, PhotoRecord>;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  movingSlotId: string | null;
  onCardClick: (slot: PersonnelSlot) => void;
  onStartMove: (slot: PersonnelSlot) => void;
  onEditClick: (slot: PersonnelSlot) => void;
  onDragStart: (slot: PersonnelSlot, e: DragEvent<HTMLDivElement>) => void;
  onDropOnSlot: (targetSlot: PersonnelSlot, e: DragEvent<HTMLDivElement>) => void;
  onDropIntoPool: (e: DragEvent<HTMLElement>) => void;
}

export function PoolSidebar({
  poolSlots,
  photos,
  searchQuery,
  onSearchChange,
  movingSlotId,
  onCardClick,
  onStartMove,
  onEditClick,
  onDragStart,
  onDropOnSlot,
  onDropIntoPool,
}: PoolSidebarProps) {
  const [filterMode, setFilterMode] = useState<'all' | 'filled' | 'empty'>('all');
  const [isDragOverPool, setIsDragOverPool] = useState(false);

  const normalizedHasQuery = searchQuery.trim().length > 0;
  const filteredSlots = poolSlots.filter((slot) => {
    if (filterMode === 'filled' && !isSlotFilled(slot)) return false;
    if (filterMode === 'empty' && isSlotFilled(slot)) return false;
    if (normalizedHasQuery && !slotMatchesQuery(slot, searchQuery)) return false;
    return true;
  });

  const emptyCount = poolSlots.filter((s) => !isSlotFilled(s)).length;

  return (
    <aside
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOverPool(true);
      }}
      onDragLeave={() => setIsDragOverPool(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOverPool(false);
        onDropIntoPool(e);
      }}
      className={`no-print w-full lg:w-[290px] xl:w-[305px] shrink-0 bg-white border rounded-lg flex flex-col max-h-[calc(100vh-140px)] lg:sticky lg:top-4 transition-colors ${
        isDragOverPool ? 'border-[#B08D3B] bg-[#FFFBEB]/40' : 'border-[#DDE3EC]'
      }`}
    >
      <div className="p-4 border-b border-[#EEF2F6] space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-sm font-bold text-[#0F1E33]">
            Havuz / Yedek Kutular
          </h2>
          <span
            className="font-mono text-xs font-semibold text-[#0B2545] tabular-nums"
            title={`${emptyCount} boş / ${poolSlots.length} toplam havuz kutusu`}
          >
            {poolSlots.length}/{POOL_CAPACITY}
          </span>
        </div>
        <p className="text-[11px] text-[#64748B] -mt-2">
          Sürükle-bırak, dokun-taşı veya düzenle
        </p>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Ad, sicil, rütbe veya kutu no ara..."
            className="w-full pl-8 pr-8 py-2 text-xs text-[#0F1E33] bg-[#F8FAFC] border border-[#CFD8E3] rounded-md focus:outline-none focus:bg-white focus:border-[#0B2545]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F1E33] cursor-pointer"
              aria-label="Aramayı temizle"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Interactive Filter Tabs */}
        <div className="grid grid-cols-3 gap-1 p-1 bg-[#F1F5F9] rounded-md">
          {(
            [
              { key: 'all', label: 'Tümü' },
              { key: 'filled', label: 'Dolu' },
              { key: 'empty', label: 'Boş' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilterMode(tab.key)}
              className={`py-1 text-[11px] font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                filterMode === tab.key
                  ? 'bg-white text-[#0B2545] shadow-sm'
                  : 'text-[#64748B] hover:text-[#0F1E33]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-3 overflow-y-auto flex-1 space-y-2">
        {filteredSlots.length === 0 ? (
          <div className="py-10 text-center text-xs text-[#64748B]">
            Eşleşen havuz kutusu bulunamadı.
          </div>
        ) : (
          filteredSlots.map((slot) => (
            <SlotCard
              key={slot.id}
              slot={slot}
              photo={photos[slot.id]}
              compact
              draggable
              isSelectedForMove={movingSlotId === slot.id}
              isMoveActive={Boolean(movingSlotId && movingSlotId !== slot.id)}
              isSearchMatch={normalizedHasQuery && slotMatchesQuery(slot, searchQuery)}
              isSearchDimmed={false}
              onCardClick={onCardClick}
              onStartMove={onStartMove}
              onEditClick={onEditClick}
              onDragStart={onDragStart}
              onDrop={onDropOnSlot}
            />
          ))
        )}
      </div>

      {movingSlotId && (
        <div
          className="p-2.5 border-t border-[#FDE68A] bg-[#FFFBEB] text-[11px] text-[#92400E] text-center cursor-pointer hover:bg-[#FEF3C7] transition-colors"
          onClick={() => {
            const evt = {
              preventDefault: () => {},
              dataTransfer: { getData: () => movingSlotId },
            } as unknown as DragEvent<HTMLDivElement>;
            onDropIntoPool(evt);
          }}
        >
          Seçili kutuyu havuza ({POOL_SECTION_ID}) taşımak için buraya dokunun
        </div>
      )}
    </aside>
  );
}
