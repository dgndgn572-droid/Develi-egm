import type { PersonnelSlot } from '../types/org';

export function normalizeTr(input: string): string {
  return input
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function formatTimeNow(): string {
  const now = new Date();
  return now.toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function slotMatchesQuery(slot: PersonnelSlot, rawQuery: string): boolean {
  const query = normalizeTr(rawQuery);
  if (!query) return false;
  const hay = normalizeTr(
    `${slot.slotNumber} #${slot.slotNumber} ${slot.fullName} ${slot.badgeNo} ${slot.rank} ${slot.roleTitle} ${slot.note}`
  );
  return hay.includes(query);
}

export async function compressImageFile(
  file: File,
  options: { maxWidth: number; maxHeight: number; quality: number; maxBytes: number; format?: 'image/jpeg' | 'image/png' | 'image/webp' }
): Promise<string> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Dosya okunamadı.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Görsel yüklenemedi.'));
    el.src = rawUrl;
  });

  let width = img.naturalWidth;
  let height = img.naturalHeight;
  const ratio = Math.min(options.maxWidth / width, options.maxHeight / height, 1);
  width = Math.max(1, Math.round(width * ratio));
  height = Math.max(1, Math.round(height * ratio));

  const format = options.format ?? 'image/jpeg';
  let quality = options.quality;
  let dataUrl = '';

  for (let attempt = 0; attempt < 5; attempt++) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas oluşturulamadı.');
    if (format === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
    }
    ctx.drawImage(img, 0, 0, width, height);
    dataUrl = canvas.toDataURL(format, quality);
    if (dataUrl.length <= options.maxBytes) {
      return dataUrl;
    }
    quality = Math.max(0.4, quality - 0.12);
    width = Math.max(80, Math.round(width * 0.85));
    height = Math.max(80, Math.round(height * 0.85));
  }

  return dataUrl;
}

export function matchFileToSlot(fileName: string, slots: PersonnelSlot[]): PersonnelSlot | null {
  const baseName = fileName.replace(/\.[^/.]+$/, '');
  const normBase = normalizeTr(baseName);
  const digitsOnly = baseName.replace(/[^0-9]/g, '');

  // 1. Exact sicil match
  if (digitsOnly.length >= 4) {
    const byBadge = slots.find((s) => s.badgeNo.replace(/[^0-9]/g, '') === digitsOnly);
    if (byBadge) return byBadge;
  }

  // 2. Slot number match (e.g., "12", "kutu_12", "slot_12", "012")
  const boxMatch = normBase.match(/^(?:kutu|slot|no)?\s*(\d{1,3})$/);
  if (boxMatch) {
    const n = Number(boxMatch[1]);
    if (n >= 1 && n <= 173) {
      const byNum = slots.find((s) => s.slotNumber === n);
      if (byNum) return byNum;
    }
  }

  // 3. Name match against filled names
  if (normBase.length >= 3) {
    const byExactName = slots.find((s) => s.fullName && normalizeTr(s.fullName) === normBase);
    if (byExactName) return byExactName;

    const byPartialName = slots.find((s) => {
      if (!s.fullName) return false;
      const nName = normalizeTr(s.fullName);
      return nName.includes(normBase) || normBase.includes(nName);
    });
    if (byPartialName) return byPartialName;
  }

  // 4. Sicil contained in filename
  const byBadgeInside = slots.find((s) => {
    const b = s.badgeNo.replace(/[^0-9]/g, '');
    return b.length >= 4 && baseName.includes(b);
  });
  if (byBadgeInside) return byBadgeInside;

  return null;
}
