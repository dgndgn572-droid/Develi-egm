import type { OrgUnitDef, PersonnelSlot } from '../types/org';

export const AUTHORIZED_OWNER_EMAIL = 'dgndgn572@gmail.com';
export const BUILTIN_ADMIN_EMAILS = ['develiemniyet@gmail.com'] as const;
export const SHARED_APP_URL =
  'https://ais-pre-bblk6z75cinevnu6u5w7pj-801375065129.europe-west2.run.app';
export const FIREBASE_AUTH_PROVIDERS_URL =
  'https://console.firebase.google.com/project/gen-lang-client-0633697567/authentication/providers';

const USERNAME_EMAIL_MAP: Record<string, string> = {
  dgndgn572: AUTHORIZED_OWNER_EMAIL,
  develiemniyet: BUILTIN_ADMIN_EMAILS[0],
  admin: AUTHORIZED_OWNER_EMAIL,
};

export function resolveUsernameToEmail(rawInput: string): string {
  const cleaned = rawInput.trim().toLowerCase();
  if (!cleaned) return '';
  if (cleaned.includes('@')) return cleaned;
  if (USERNAME_EMAIL_MAP[cleaned]) return USERNAME_EMAIL_MAP[cleaned];
  return `${cleaned}@gmail.com`;
}

export const TOTAL_SLOTS = 173;
export const POOL_SECTION_ID = 'pool';
export const POOL_CAPACITY = 92;

export const DEFAULT_LEFT_CREST = '/src/assets/images/kayseri_emniyet_arma_1798147294393.jpg';
export const DEFAULT_RIGHT_CREST = '/src/assets/images/egm_1845_arma_1798147294842.jpg';

export const HEADER_SUBTITLE = 'T.C. Kayseri Valiliği • Develi İlçe Emniyet Müdürlüğü';
export const HEADER_TITLE = 'DEVELİ ŞÜKRÜ KÖSE POLİS MERKEZ AMİRLİĞİ';
export const HEADER_CAPTION = 'Personel Teşkilat Şeması ve Serbest Yerleştirme';

export const RANK_OPTIONS = [
  '1. Sınıf Emniyet Müdürü',
  '2. Sınıf Emniyet Müdürü',
  '3. Sınıf Emniyet Müdürü',
  '4. Sınıf Emniyet Müdürü',
  'Emniyet Amiri',
  'Başkomiser',
  'Komiser',
  'Komiser Yardımcısı',
  'Kıdemli Başpolis Memuru',
  'Başpolis Memuru',
  'Polis Memuru',
  'Çarşı ve Mahalle Bekçisi',
];

export const ORG_UNITS: OrgUnitDef[] = [
  { id: 'ilce_mudur', label: 'İlçe Emniyet Müdürü', capacity: 1, tier: 'apex' },
  { id: 'amir_yardimci', label: 'Merkez Amir Yardımcıları', capacity: 2, tier: 'deputy' },
  { id: 'buro_1', label: '1. Koordinasyon Büro A.', capacity: 2, tier: 'bureau' },
  { id: 'buro_2', label: '2. Genel Bilgi Toplama', capacity: 2, tier: 'bureau' },
  { id: 'buro_3', label: '3. Destek Büro A.', capacity: 2, tier: 'bureau' },
  { id: 'buro_4', label: '4. Personel Büro A.', capacity: 2, tier: 'bureau' },
  { id: 'buro_5', label: '5. Trafik Denetleme A.', capacity: 6, tier: 'bureau' },
  { id: 'buro_6', label: '6. Toplum Destekli Büro', capacity: 3, tier: 'bureau' },
  { id: 'buro_7', label: '7. Olay Yeri İnceleme', capacity: 3, tier: 'bureau' },
  { id: 'buro_8', label: '8. Suç Önleme ve Soruşturma', capacity: 4, tier: 'bureau' },
  { id: 'buro_9', label: '9. İdari İşlemler Büro A.', capacity: 3, tier: 'bureau' },
  { id: 'buro_10', label: '10. Arşiv ve Dokümantasyon', capacity: 3, tier: 'bureau' },
  { id: 'buro_11', label: '11. Terörle Mücadele Büro', capacity: 3, tier: 'bureau' },
  { id: 'buro_12', label: '12. Güvenlik Büro Amirliği', capacity: 3, tier: 'bureau' },
  { id: 'buro_13', label: '13. 1. Grup Amirliği', capacity: 6, tier: 'group' },
  { id: 'buro_14', label: '14. 2. Grup Amirliği', capacity: 6, tier: 'group' },
  { id: 'buro_15', label: '15. 3. Grup Amirliği', capacity: 6, tier: 'group' },
  { id: 'buro_16', label: '16. 4. Grup Amirliği', capacity: 6, tier: 'group' },
  { id: 'buro_17', label: '17. İzinli Personel', capacity: 5, tier: 'special' },
  { id: 'buro_18', label: '18. Çarşı ve Mahalle Bekçileri', capacity: 13, tier: 'special' },
];

export const UNIT_MAP: Record<string, OrgUnitDef> = Object.fromEntries(
  ORG_UNITS.map((unit) => [unit.id, unit])
);

export const FREE_CANVAS_WIDTH = 1380;
export const FREE_CANVAS_HEIGHT = 1780;
export const FREE_CARD_WIDTH = 148;
export const FREE_CARD_HEIGHT = 104;

export interface FreeUnitHeader {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export function buildAutoFreeLayout(): {
  positions: Record<string, { x: number; y: number }>;
  headers: FreeUnitHeader[];
} {
  const positions: Record<string, { x: number; y: number }> = {};
  const headers: FreeUnitHeader[] = [];
  const gapX = 10;
  const gapY = 10;
  const padX = 14;
  const headerH = 28;
  const padBottom = 12;

  let slotCursor = 1;

  // Tier 1: İlçe Emniyet Müdürü (1 slot centered)
  const apexW = FREE_CARD_WIDTH + padX * 2;
  const apexH = headerH + FREE_CARD_HEIGHT + padBottom;
  const apexX = Math.round((FREE_CANVAS_WIDTH - apexW) / 2);
  headers.push({
    id: 'ilce_mudur',
    label: 'İlçe Emniyet Müdürü',
    x: apexX,
    y: 18,
    width: apexW,
    height: apexH,
  });
  positions[`slot_${slotCursor++}`] = { x: apexX + padX, y: 18 + headerH };

  // Tier 2: Merkez Amir Yardımcıları (2 slots centered)
  const depW = FREE_CARD_WIDTH * 2 + gapX + padX * 2;
  const depH = headerH + FREE_CARD_HEIGHT + padBottom;
  const depX = Math.round((FREE_CANVAS_WIDTH - depW) / 2);
  const depY = 18 + apexH + 22;
  headers.push({
    id: 'amir_yardimci',
    label: 'Merkez Amir Yardımcıları',
    x: depX,
    y: depY,
    width: depW,
    height: depH,
  });
  for (let i = 0; i < 2; i++) {
    positions[`slot_${slotCursor++}`] = {
      x: depX + padX + i * (FREE_CARD_WIDTH + gapX),
      y: depY + headerH,
    };
  }

  const placeRow = (
    unitIds: string[],
    colsMap: Record<string, number>,
    startY: number
  ): number => {
    const widths = unitIds.map((id) => {
      const cols = colsMap[id] ?? 2;
      return cols * FREE_CARD_WIDTH + (cols - 1) * gapX + padX * 2;
    });
    const rowGap = 18;
    const totalW = widths.reduce((sum, w) => sum + w, 0) + rowGap * (unitIds.length - 1);
    let cursorX = Math.max(20, Math.round((FREE_CANVAS_WIDTH - totalW) / 2));
    let maxH = 0;

    unitIds.forEach((id, idx) => {
      const unit = UNIT_MAP[id];
      const cols = colsMap[id] ?? 2;
      const rows = Math.ceil(unit.capacity / cols);
      const boxW = widths[idx];
      const boxH = headerH + rows * FREE_CARD_HEIGHT + (rows - 1) * gapY + padBottom;
      headers.push({
        id: unit.id,
        label: unit.label,
        x: cursorX,
        y: startY,
        width: boxW,
        height: boxH,
      });

      for (let i = 0; i < unit.capacity; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        positions[`slot_${slotCursor++}`] = {
          x: cursorX + padX + col * (FREE_CARD_WIDTH + gapX),
          y: startY + headerH + row * (FREE_CARD_HEIGHT + gapY),
        };
      }

      cursorX += boxW + rowGap;
      if (boxH > maxH) maxH = boxH;
    });

    return startY + maxH + 22;
  };

  let y = depY + depH + 26;
  y = placeRow(['buro_1', 'buro_2', 'buro_3', 'buro_4'], { buro_1: 2, buro_2: 2, buro_3: 2, buro_4: 2 }, y);
  y = placeRow(['buro_5', 'buro_6', 'buro_7'], { buro_5: 3, buro_6: 2, buro_7: 2 }, y);
  y = placeRow(['buro_8', 'buro_9', 'buro_10'], { buro_8: 2, buro_9: 3, buro_10: 3 }, y);
  y = placeRow(['buro_11', 'buro_12'], { buro_11: 3, buro_12: 3 }, y);
  y = placeRow(['buro_13', 'buro_14'], { buro_13: 3, buro_14: 3 }, y);
  y = placeRow(['buro_15', 'buro_16'], { buro_15: 3, buro_16: 3 }, y);
  y = placeRow(['buro_17'], { buro_17: 5 }, y);
  placeRow(['buro_18'], { buro_18: 7 }, y);

  // Pool default positions stacked cleanly near bottom off-grid if ever queried
  for (let i = 0; i < POOL_CAPACITY; i++) {
    const col = i % 8;
    const row = Math.floor(i / 8);
    positions[`slot_${slotCursor++}`] = {
      x: 24 + col * (FREE_CARD_WIDTH + 10),
      y: 40 + row * (FREE_CARD_HEIGHT + 10),
    };
  }

  return { positions, headers };
}

export function buildDefaultSlots(): PersonnelSlot[] {
  const { positions } = buildAutoFreeLayout();
  const slots: PersonnelSlot[] = [];
  let num = 1;

  for (const unit of ORG_UNITS) {
    for (let i = 0; i < unit.capacity; i++) {
      const id = `slot_${num}`;
      const pos = positions[id] ?? { x: 40, y: 40 };
      slots.push({
        id,
        slotNumber: num,
        sectionId: unit.id,
        order: i,
        fullName: '',
        badgeNo: '',
        rank: '',
        roleTitle: '',
        phone: '',
        note: '',
        hasPhoto: false,
        freeX: pos.x,
        freeY: pos.y,
        isPersisted: false,
      });
      num++;
    }
  }

  for (let i = 0; i < POOL_CAPACITY; i++) {
    const id = `slot_${num}`;
    const pos = positions[id] ?? { x: 40, y: 40 };
    slots.push({
      id,
      slotNumber: num,
      sectionId: POOL_SECTION_ID,
      order: i,
      fullName: '',
      badgeNo: '',
      rank: '',
      roleTitle: '',
      phone: '',
      note: '',
      hasPhoto: false,
      freeX: pos.x,
      freeY: pos.y,
      isPersisted: false,
    });
    num++;
  }

  return slots;
}

export function isSlotFilled(slot: PersonnelSlot): boolean {
  return Boolean(
    slot.fullName.trim() ||
      slot.badgeNo.trim() ||
      slot.rank.trim() ||
      slot.roleTitle.trim() ||
      slot.phone.trim() ||
      slot.note.trim() ||
      slot.hasPhoto
  );
}
