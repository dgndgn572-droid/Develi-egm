import type { DragEvent } from 'react';
import { isSlotFilled, ORG_UNITS } from '../constants/orgStructure';
import type { PersonnelSlot, PhotoRecord } from '../types/org';
import { slotMatchesQuery } from '../utils/image';
import { ChartHeader } from './ChartHeader';
import { SlotCard } from './SlotCard';

interface HierarchyBoardProps {
  slots: PersonnelSlot[];
  photos: Record<string, PhotoRecord>;
  leftCrestUrl: string;
  rightCrestUrl: string;
  searchQuery: string;
  movingSlotId: string | null;
  onCardClick: (slot: PersonnelSlot) => void;
  onStartMove: (slot: PersonnelSlot) => void;
  onEditClick: (slot: PersonnelSlot) => void;
  onDragStart: (slot: PersonnelSlot, e: DragEvent<HTMLDivElement>) => void;
  onDropOnSlot: (targetSlot: PersonnelSlot, e: DragEvent<HTMLDivElement>) => void;
  onDropOnUnit: (unitId: string, e: DragEvent<HTMLElement>) => void;
}

export function HierarchyBoard({
  slots,
  photos,
  leftCrestUrl,
  rightCrestUrl,
  searchQuery,
  movingSlotId,
  onCardClick,
  onStartMove,
  onEditClick,
  onDragStart,
  onDropOnSlot,
  onDropOnUnit,
}: HierarchyBoardProps) {
  const hasQuery = searchQuery.trim().length > 0;

  const getUnitSlots = (unitId: string) =>
    slots
      .filter((s) => s.sectionId === unitId)
      .sort((a, b) => a.order - b.order || a.slotNumber - b.slotNumber);

  const apexUnit = ORG_UNITS[0];
  const deputyUnit = ORG_UNITS[1];
  const bureauUnits = ORG_UNITS.filter((u) => u.tier === 'bureau');
  const groupUnits = ORG_UNITS.filter((u) => u.tier === 'group');
  const specialUnits = ORG_UNITS.filter((u) => u.tier === 'special');

  const renderUnitSection = (unit: (typeof ORG_UNITS)[number], gridColsClass: string) => {
    const unitSlots = getUnitSlots(unit.id);
    const filledCount = unitSlots.filter(isSlotFilled).length;

    return (
      <section
        key={unit.id}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          onDropOnUnit(unit.id, e);
        }}
        className="bg-white border border-[#D4DCE8] rounded-md overflow-hidden print-break-inside-avoid flex flex-col"
      >
        <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#0B2545] text-white">
          <h3 className="text-xs font-bold truncate">{unit.label}</h3>
          <span className="font-mono text-[11px] text-[#CBD5E1] tabular-nums whitespace-nowrap shrink-0">
            {filledCount}/{unitSlots.length}
          </span>
        </div>

        <div className={`p-2.5 grid gap-2 ${gridColsClass} flex-1 content-start`}>
          {unitSlots.map((slot) => {
            const match = hasQuery && slotMatchesQuery(slot, searchQuery);
            return (
              <SlotCard
                key={slot.id}
                slot={slot}
                photo={photos[slot.id]}
                compact
                draggable
                isSelectedForMove={movingSlotId === slot.id}
                isMoveActive={Boolean(movingSlotId && movingSlotId !== slot.id)}
                isSearchMatch={match}
                isSearchDimmed={hasQuery && !match}
                onCardClick={onCardClick}
                onStartMove={onStartMove}
                onEditClick={onEditClick}
                onDragStart={onDragStart}
                onDrop={onDropOnSlot}
              />
            );
          })}
        </div>
      </section>
    );
  };

  return (
    <div className="print-sheet bg-white border border-[#DDE3EC] rounded-lg overflow-hidden">
      <ChartHeader leftCrestUrl={leftCrestUrl} rightCrestUrl={rightCrestUrl} />

      <div className="p-4 sm:p-6 bg-[#F8FAFC] space-y-6">
        {/* Tier 1: İlçe Emniyet Müdürü */}
        <div className="flex flex-col items-center">
          <div className="w-full max-w-xs">
            {renderUnitSection(apexUnit, 'grid-cols-1')}
          </div>
          <div className="w-[2px] h-5 bg-[#0B2545]/30" aria-hidden="true" />
        </div>

        {/* Tier 2: Merkez Amir Yardımcıları */}
        <div className="flex flex-col items-center">
          <div className="w-full max-w-xl">
            {renderUnitSection(deputyUnit, 'grid-cols-1 sm:grid-cols-2')}
          </div>
          <div className="w-[2px] h-5 bg-[#0B2545]/30" aria-hidden="true" />
          <div className="w-full h-[1px] bg-[#CBD5E1]" aria-hidden="true" />
        </div>

        {/* Tier 3: 1 - 12 Bürolar */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {bureauUnits.map((unit) =>
            renderUnitSection(
              unit,
              unit.capacity >= 6
                ? 'grid-cols-1 sm:grid-cols-2'
                : 'grid-cols-1 sm:grid-cols-2'
            )
          )}
        </div>

        {/* Tier 4: 13 - 16 Grup Amirlikleri */}
        <div className="pt-2 border-t border-[#DDE3EC]">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {groupUnits.map((unit) =>
              renderUnitSection(unit, 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3')
            )}
          </div>
        </div>

        {/* Tier 5: 17 İzinli Personel & 18 Çarşı ve Mahalle Bekçileri */}
        <div className="pt-2 border-t border-[#DDE3EC] space-y-4">
          {specialUnits.map((unit) =>
            renderUnitSection(
              unit,
              unit.capacity >= 10
                ? 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4'
                : 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5'
            )
          )}
        </div>
      </div>
    </div>
  );
}
