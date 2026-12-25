import { useRef, useState } from 'react';
import { Check, ImagePlus, Upload, X } from 'lucide-react';
import { UNIT_MAP } from '../constants/orgStructure';
import type { PersonnelSlot } from '../types/org';
import { compressImageFile, matchFileToSlot } from '../utils/image';

interface PendingPhotoItem {
  id: string;
  fileName: string;
  dataUrl: string;
  targetSlotId: string;
  matchedReason: string;
}

interface BulkPhotoModalProps {
  open: boolean;
  slots: PersonnelSlot[];
  onApply: (items: Array<{ slotId: string; dataUrl: string; fileName: string }>) => Promise<void>;
  onClose: () => void;
}

export function BulkPhotoModal({ open, slots, onApply, onClose }: BulkPhotoModalProps) {
  const [items, setItems] = useState<PendingPhotoItem[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files ?? []).filter((f) =>
      f.type.startsWith('image/')
    );
    if (fileList.length === 0) return;

    setIsProcessing(true);
    setErrorMsg(null);
    const next: PendingPhotoItem[] = [];
    const usedIds = new Set(items.map((it) => it.targetSlotId).filter(Boolean));

    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      try {
        const dataUrl = await compressImageFile(file, {
          maxWidth: 220,
          maxHeight: 275,
          quality: 0.76,
          maxBytes: 185000,
          format: 'image/jpeg',
        });
        const matched = matchFileToSlot(file.name, slots);
        let targetSlotId = '';
        let matchedReason = 'Eşleşme seçin';

        if (matched) {
          targetSlotId = matched.id;
          matchedReason = `Otomatik (#${matched.slotNumber})`;
          usedIds.add(matched.id);
        } else {
          // Pick first unfilled slot if any is available
          const firstOpen = slots.find((s) => !s.hasPhoto && !usedIds.has(s.id));
          if (firstOpen) {
            targetSlotId = firstOpen.id;
            matchedReason = 'Önerilen boş kutu';
            usedIds.add(firstOpen.id);
          }
        }

        next.push({
          id: `${Date.now()}_${i}_${file.name}`,
          fileName: file.name,
          dataUrl,
          targetSlotId,
          matchedReason,
        });
      } catch {
        setErrorMsg(`${file.name} dosyası işlenemedi.`);
      }
    }

    setItems((prev) => [...prev, ...next]);
    setIsProcessing(false);
    e.target.value = '';
  };

  const handleChangeTarget = (itemId: string, newSlotId: string) => {
    setItems((prev) =>
      prev.map((it) =>
        it.id === itemId
          ? { ...it, targetSlotId: newSlotId, matchedReason: 'Manuel seçildi' }
          : it
      )
    );
  };

  const handleRemoveItem = (itemId: string) => {
    setItems((prev) => prev.filter((it) => it.id !== itemId));
  };

  const handleApplyAll = async () => {
    const valid = items
      .filter((it) => it.targetSlotId)
      .map((it) => ({
        slotId: it.targetSlotId,
        dataUrl: it.dataUrl,
        fileName: it.fileName,
      }));
    if (valid.length === 0) return;

    setIsUploading(true);
    try {
      await onApply(valid);
      setItems([]);
      onClose();
    } catch {
      setErrorMsg('Fotoğraflar kaydedilirken bir hata oluştu.');
    } finally {
      setIsUploading(false);
    }
  };

  const assignedCount = items.filter((it) => Boolean(it.targetSlotId)).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E33]/50 backdrop-blur-[1px] px-4 py-6 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-photo-title"
    >
      <div className="w-full max-w-3xl max-h-[88vh] flex flex-col bg-white border border-[#DDE3EC] rounded-lg shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 bg-[#0B2545] text-white border-b-2 border-[#B08D3B] shrink-0">
          <div>
            <h2 id="bulk-photo-title" className="text-base font-bold">
              Toplu Fotoğraf Yükle
            </h2>
            <p className="text-xs text-[#CBD5E1] mt-0.5">
              Dosya adını sicil no, kutu no veya ad-soyad ile otomatik eşleştirir.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setItems([]);
              onClose();
            }}
            className="p-1.5 text-[#CBD5E1] hover:text-white rounded-md cursor-pointer"
            aria-label="Kapat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#F8FAFC] border border-dashed border-[#CBD5E1] rounded-md">
            <div className="flex items-center gap-3 min-w-0">
              <ImagePlus className="w-5 h-5 text-[#0B2545] shrink-0" />
              <div className="text-xs text-[#475569]">
                <p className="font-semibold text-[#0F1E33]">
                  Birden fazla fotoğraf seçin (JPG, PNG, WebP)
                </p>
                <p>Örnek dosya adları: 312456.jpg, kutu_12.png, ahmet_yilmaz.jpg</p>
              </div>
            </div>
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleFilesSelected}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={isProcessing || isUploading}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B2545] rounded-md hover:bg-[#133A6A] transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              {isProcessing ? 'Hazırlanıyor...' : 'Dosya Seç'}
            </button>
          </div>

          {errorMsg && (
            <p className="text-xs font-medium text-[#B91C1C] px-3 py-2 bg-[#FEF2F2] border border-[#FECACA] rounded-md">
              {errorMsg}
            </p>
          )}

          {items.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#64748B]">
              Henüz fotoğraf seçilmedi. Yukarıdaki &ldquo;Dosya Seç&rdquo; düğmesini kullanın.
            </div>
          ) : (
            <div className="divide-y divide-[#EEF2F6] border border-[#DDE3EC] rounded-md">
              {items.map((item) => (
                <div key={item.id} className="flex flex-col sm:flex-row sm:items-center gap-3 p-3">
                  <img
                    src={item.dataUrl}
                    alt={item.fileName}
                    className="w-12 h-14 object-cover rounded border border-[#CBD5E1] shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#0F1E33] truncate">
                      {item.fileName}
                    </p>
                    <p className="text-[11px] text-[#64748B] mt-0.5">
                      {item.matchedReason}
                    </p>
                  </div>
                  <select
                    value={item.targetSlotId}
                    onChange={(e) => handleChangeTarget(item.id, e.target.value)}
                    className="w-full sm:w-64 px-2.5 py-1.5 text-xs text-[#0F1E33] bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:border-[#0B2545]"
                  >
                    <option value="">— Hedef kutu seçin —</option>
                    {slots.map((slot) => {
                      const unitLabel =
                        slot.sectionId === 'pool'
                          ? 'Havuz'
                          : UNIT_MAP[slot.sectionId]?.label ?? slot.sectionId;
                      return (
                        <option key={slot.id} value={slot.id}>
                          #{slot.slotNumber} · {slot.fullName || 'Boş'} ({unitLabel})
                        </option>
                      );
                    })}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(item.id)}
                    className="p-1.5 text-[#64748B] hover:text-[#B91C1C] rounded cursor-pointer self-end sm:self-center"
                    aria-label="Listeden kaldır"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 px-6 py-4 bg-[#F8FAFC] border-t border-[#EEF2F6] shrink-0">
          <p className="text-xs text-[#64748B] tabular-nums">
            Eşleşen: <strong className="text-[#0F1E33]">{assignedCount}</strong> / {items.length}
          </p>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setItems([]);
                onClose();
              }}
              disabled={isUploading}
              className="px-4 py-2 text-xs font-semibold text-[#334155] bg-white border border-[#CBD5E1] rounded-md hover:bg-[#F1F5F9] transition-colors cursor-pointer"
            >
              İptal
            </button>
            <button
              type="button"
              onClick={handleApplyAll}
              disabled={isUploading || assignedCount === 0}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-[#0B2545] rounded-md hover:bg-[#133A6A] transition-colors cursor-pointer disabled:opacity-50"
            >
              <Check className="w-3.5 h-3.5" />
              {isUploading ? 'Yükleniyor...' : `${assignedCount} Fotoğrafı Kaydet`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
