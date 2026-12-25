export type WorkspaceMode = 'hierarchy' | 'free';

export interface OrgUnitDef {
  id: string;
  label: string;
  capacity: number;
  tier: 'apex' | 'deputy' | 'bureau' | 'group' | 'special';
  shortCode?: string;
}

export interface PersonnelSlot {
  id: string;
  slotNumber: number;
  sectionId: string;
  order: number;
  fullName: string;
  badgeNo: string;
  rank: string;
  roleTitle: string;
  phone: string;
  note: string;
  hasPhoto: boolean;
  freeX: number;
  freeY: number;
  isPersisted?: boolean;
}

export interface ChartSettings {
  mode: WorkspaceMode;
  leftCrestUrl: string;
  rightCrestUrl: string;
  lastSavedLabel: string;
}

export interface ChartBackupPayload {
  app: string;
  version: number;
  exportedAt: string;
  settings: ChartSettings;
  slots: Array<Omit<PersonnelSlot, 'isPersisted'>>;
  photos: Record<string, { dataUrl: string; fileName: string }>;
}

export interface PhotoRecord {
  slotId: string;
  dataUrl: string;
  fileName: string;
}

export type AdminEntryRole = 'admin' | 'viewer';
export type UserAccessRole = 'superAdmin' | 'admin' | 'viewer' | 'unverified' | 'unauthorized';

export interface AllowedAdmin {
  email: string;
  label: string;
  role: AdminEntryRole;
}

