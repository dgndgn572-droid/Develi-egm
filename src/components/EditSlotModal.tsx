import { useEffect, useRef, useState } from 'react';
import { Trash2, Upload, User, X } from 'lucide-react';
import { ORG_UNITS, POOL_SECTION_ID, RANK_OPTIONS } from '../constants/orgStructure';
import type { PersonnelSlot, PhotoRecord } from '../types/org';
import { compressImageFile } from '../utils/image';

interface EditSlotModalProps {
  slot: PersonnelSlot | null;
  photo?: PhotoRecord;
  isSaving: boolean;
  onSave: (
    updated: PersonnelSlot,
    photoChange: { type: 'keep' } | { type: 'remove' } | { type: 'set'; dataUrl: string; fileName: string }
  ) => void;
  onClearSlot: (slot: PersonnelSlot) => void;
  onClose: () => void;
}

export function EditSlotModal({
  slot,
  photo,
  isSaving,
  onSave,
  onClearSlot,
  onClose,
}: EditSlotModalProps) {
  const [fullName, setFullName] = useState('');
  const [badgeNo, setBadgeNo] = useState('');
  const [rank, setRank] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [sectionId, setSectionId] = useState(POOL_SECTION_ID);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [photoChange, setPhotoChange] = useState<
    { type: 'keep' } | { type: 'remove' } | { type: 'set'; dataUrl: string; fileName: string }
  >({ type: 'keep' });
  const [photoError, setPhotoError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!slot) return;
    setFullName(slot.fullName);
    setBadgeNo(slot.badgeNo);
    setRank(slot.rank);
    setRoleTitle(slot.roleTitle);
    setPhone(slot.phone);
    setNote(slot.note);
    setSectionId(slot.sectionId);
    setPreviewUrl(photo?.dataUrl ?? null);
    setPhotoChange({ type: 'keep' });
    setPhotoError(null);
  }, [slot, photo]);

  if (!slot) return null;

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError(null);
    if (!file.type.startsWith('image/')) {
      setPhotoError('Lütfen geçerli bir görsel dosyası (JPG, PNG, WebP) seçin.');
      return;
    }
    try {
      const dataUrl = await compressImageFile(file, {
        maxWidth: 220,
        maxHeight: 275,
        quality: 0.78,
        maxBytes: 185000,
        format: 'image/jpeg',
      });
      setPreviewUrl(dataUrl);
      setPhotoChange({ type: 'set', dataUrl, fileName: file.name });
    } catch {
      setPhotoError('Fotoğraf işlenemedi. Farklı bir görsel deneyin.');
    }
    e.target.value = '';
  };

  const handleRemovePhoto = () => {
    setPreviewUrl(null);
    setPhotoChange({ type: 'remove' });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const hasPhotoNext =
      photoChange.type === 'set'
        ? true
        : photoChange.type === 'remove'
          ? false
          : Boolean(photo?.dataUrl);

    onSave(
      {
        ...slot,
        sectionId,
        fullName: fullName.trim().slice(0, 120),
        badgeNo: badgeNo.trim().slice(0, 40),
        rank: rank.trim().slice(0, 80),
        roleTitle: roleTitle.trim().slice(0, 100),
        phone: phone.trim().slice(0, 40),
        note: note.trim().slice(0, 300),
        hasPhoto: hasPhotoNext,
      },
      photoChange
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E33]/50 backdrop-blur-[1px] px-4 py-6 overflow-y-auto no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-slot-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-xl bg-white border border-[#DDE3EC] rounded-lg shadow-xl overflow-hidden my-auto"
      >
        <div className="flex items-center justify-between px-6 py-4 bg-[#0B2545] text-white border-b-2 border-[#B08D3B]">
          <div>
            <p className="text-[11px] text-[#CBD5E1] font-mono tabular-nums">
              Kutu #{slot.slotNumber}
            </p>
            <h2 id="edit-slot-title" className="text-base font-bold">
              Personel Kartı Düzenle
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#CBD5E1] hover:text-white rounded-md cursor-pointer"
            aria-label="Kapat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Photo Row */}
          <div className="flex items-center gap-4 pb-5 border-b border-[#EEF2F6]">
            <div className="w-20 h-24 rounded-md border border-[#CBD5E1] bg-[#F1F5F9] overflow-hidden flex items-center justify-center shrink-0">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Personel fotoğrafı"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-8 h-8 text-[#94A3B8]" />
              )}
            </div>

            <div className="space-y-2 min-w-0 flex-1">
              <p className="text-xs font-semibold text-[#0F1E33]">
                Personel Fotoğrafı
              </p>
              <p className="text-xs text-[#64748B]">
                Görsel otomatik küçültülerek güvenli şekilde buluta kaydedilir.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoSelect}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B2545] bg-[#F4F6F9] border border-[#CFD8E3] rounded-md hover:bg-[#E8EDF4] transition-colors cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Fotoğraf Seç
                </button>
                {previewUrl && (
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-md hover:bg-[#FEE2E2] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Kaldır
                  </button>
                )}
              </div>
              {photoError && (
                <p className="text-xs font-medium text-[#B91C1C]">{photoError}</p>
              )}
            </div>
          </div>

          {/* Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="edit-section"
                className="block text-xs font-semibold text-[#334155] mb-1.5"
              >
                Birim / Bölüm
              </label>
              <select
                id="edit-section"
                value={sectionId}
                onChange={(e) => setSectionId(e.target.value)}
                className="w-full px-3 py-2 text-sm text-[#0F1E33] bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:border-[#0B2545]"
              >
                {ORG_UNITS.map((unit) => (
                  <option key={unit.id} value={unit.id}>
                    {unit.label} ({unit.capacity} Kutu)
                  </option>
                ))}
                <option value={POOL_SECTION_ID}>Havuz / Yedek Kutular</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="edit-fullname"
                className="block text-xs font-semibold text-[#334155] mb-1.5"
              >
                Ad Soyad
              </label>
              <input
                id="edit-fullname"
                type="text"
                maxLength={120}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Örn: Ahmet Yılmaz"
                className="w-full px-3 py-2 text-sm text-[#0F1E33] bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:border-[#0B2545]"
              />
            </div>

            <div>
              <label
                htmlFor="edit-badge"
                className="block text-xs font-semibold text-[#334155] mb-1.5"
              >
                Sicil No
              </label>
              <input
                id="edit-badge"
                type="text"
                maxLength={40}
                value={badgeNo}
                onChange={(e) => setBadgeNo(e.target.value)}
                placeholder="Örn: 312456"
                className="w-full px-3 py-2 text-sm font-mono tabular-nums text-[#0F1E33] bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:border-[#0B2545]"
              />
            </div>

            <div>
              <label
                htmlFor="edit-rank"
                className="block text-xs font-semibold text-[#334155] mb-1.5"
              >
                Rütbe
              </label>
              <input
                id="edit-rank"
                type="text"
                list="rank-options-list"
                maxLength={80}
                value={rank}
                onChange={(e) => setRank(e.target.value)}
                placeholder="Örn: Polis Memuru"
                className="w-full px-3 py-2 text-sm text-[#0F1E33] bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:border-[#0B2545]"
              />
              <datalist id="rank-options-list">
                {RANK_OPTIONS.map((r) => (
                  <option key={r} value={r} />
                ))}
              </datalist>
            </div>

            <div>
              <label
                htmlFor="edit-role"
                className="block text-xs font-semibold text-[#334155] mb-1.5"
              >
                Görev / Ünvan
              </label>
              <input
                id="edit-role"
                type="text"
                maxLength={100}
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                placeholder="Örn: Büro Amiri"
                className="w-full px-3 py-2 text-sm text-[#0F1E33] bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:border-[#0B2545]"
              />
            </div>

            <div>
              <label
                htmlFor="edit-phone"
                className="block text-xs font-semibold text-[#334155] mb-1.5"
              >
                Telefon (İsteğe Bağlı)
              </label>
              <input
                id="edit-phone"
                type="text"
                maxLength={40}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="05XX XXX XX XX"
                className="w-full px-3 py-2 text-sm font-mono tabular-nums text-[#0F1E33] bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:border-[#0B2545]"
              />
            </div>

            <div>
              <label
                htmlFor="edit-note"
                className="block text-xs font-semibold text-[#334155] mb-1.5"
              >
                Not (İsteğe Bağlı)
              </label>
              <input
                id="edit-note"
                type="text"
                maxLength={300}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Kısa açıklama..."
                className="w-full px-3 py-2 text-sm text-[#0F1E33] bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:border-[#0B2545]"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-[#F8FAFC] border-t border-[#EEF2F6]">
          <button
            type="button"
            onClick={() => onClearSlot(slot)}
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#B91C1C] bg-white border border-[#FECACA] rounded-md hover:bg-[#FEF2F2] transition-colors cursor-pointer disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Kutuyu Boşalt
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2 text-xs font-semibold text-[#334155] bg-white border border-[#CBD5E1] rounded-md hover:bg-[#F1F5F9] transition-colors cursor-pointer disabled:opacity-50"
            >
              İptal
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2 text-xs font-semibold text-white bg-[#0B2545] rounded-md hover:bg-[#133A6A] transition-colors cursor-pointer disabled:opacity-50"
            >
              {isSaving ? 'Kaydediliyor...' : 'Kaydet'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
