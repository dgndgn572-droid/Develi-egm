import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  initializeFirestore,
  limit,
  persistentLocalCache,
  persistentMultipleTabManager,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  AUTHORIZED_OWNER_EMAIL,
  BUILTIN_ADMIN_EMAILS,
  buildDefaultSlots,
} from '../constants/orgStructure';
import type {
  AdminEntryRole,
  AllowedAdmin,
  ChartSettings,
  PersonnelSlot,
  PhotoRecord,
  UserAccessRole,
} from '../types/org';
import { formatTimeNow } from '../utils/image';

const app = initializeApp(firebaseConfig);

function createFirestoreClient(): Firestore {
  try {
    return initializeFirestore(
      app,
      {
        experimentalAutoDetectLongPolling: true,
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    try {
      return initializeFirestore(
        app,
        { experimentalAutoDetectLongPolling: true },
        firebaseConfig.firestoreDatabaseId
      );
    } catch {
      return getFirestore(app, firebaseConfig.firestoreDatabaseId);
    }
  }
}

export const db = createFirestoreClient();
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function isOfflineOrUnavailableError(error: unknown): boolean {
  if (!error) return false;
  const code =
    typeof error === 'object' && 'code' in error ? String((error as { code?: unknown }).code) : '';
  const message =
    error instanceof Error
      ? error.message.toLowerCase()
      : typeof error === 'string'
      ? error.toLowerCase()
      : '';
  return (
    code === 'unavailable' ||
    code === 'deadline-exceeded' ||
    message.includes('the client is offline') ||
    message.includes('client is offline') ||
    message.includes('could not reach cloud firestore') ||
    message.includes('code=unavailable') ||
    message.includes('network-request-failed')
  );
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (isOfflineOrUnavailableError(error)) {
      console.warn('Firestore backend temporarily unreachable; operating with local cache/retry.');
    }
  }
}
void testConnection();

export function isSuperAdminUser(user: User | null): boolean {
  return Boolean(
    user &&
      user.emailVerified &&
      user.email &&
      user.email.toLowerCase() === AUTHORIZED_OWNER_EMAIL.toLowerCase()
  );
}

export async function resolveUserAccessRole(user: User | null): Promise<UserAccessRole> {
  if (!user || !user.email) return 'unauthorized';
  if (!user.emailVerified) return 'unverified';
  const emailLower = user.email.trim().toLowerCase();
  if (emailLower === AUTHORIZED_OWNER_EMAIL.toLowerCase()) {
    return 'superAdmin';
  }
  if (BUILTIN_ADMIN_EMAILS.some((email) => email.toLowerCase() === emailLower)) {
    return 'admin';
  }
  try {
    const snap = await getDoc(doc(db, 'allowedAdmins', emailLower));
    if (!snap.exists()) return 'unauthorized';
    const data = snap.data();
    return data.role === 'admin' ? 'admin' : 'viewer';
  } catch (error) {
    console.warn('Access check rejected:', error);
    return 'unauthorized';
  }
}

export async function loadAllowedAdmins(): Promise<AllowedAdmin[]> {
  try {
    const snap = await getDocs(query(collection(db, 'allowedAdmins'), limit(100)));
    const list: AllowedAdmin[] = [];
    snap.forEach((d) => {
      const data = d.data();
      if (typeof data.email === 'string') {
        list.push({
          email: data.email,
          label: typeof data.label === 'string' ? data.label : '',
          role: data.role === 'admin' ? 'admin' : 'viewer',
        });
      }
    });
    return list.sort((a, b) => a.email.localeCompare(b.email, 'tr'));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'allowedAdmins');
  }
}

export async function addAllowedAdmin(
  superAdminUid: string,
  rawEmail: string,
  rawLabel: string,
  role: AdminEntryRole
): Promise<AllowedAdmin> {
  const email = rawEmail.trim().toLowerCase();
  const label = rawLabel.trim().slice(0, 80);
  try {
    await setDoc(doc(db, 'allowedAdmins', email), {
      email,
      label,
      role,
      addedBy: superAdminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { email, label, role };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `allowedAdmins/${email}`);
  }
}

export async function updateAllowedAdmin(
  rawEmail: string,
  rawLabel: string,
  role: AdminEntryRole
): Promise<void> {
  const email = rawEmail.trim().toLowerCase();
  const label = rawLabel.trim().slice(0, 80);
  try {
    await updateDoc(doc(db, 'allowedAdmins', email), {
      label,
      role,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `allowedAdmins/${email}`);
  }
}

export async function removeAllowedAdmin(rawEmail: string): Promise<void> {
  const email = rawEmail.trim().toLowerCase();
  try {
    await deleteDoc(doc(db, 'allowedAdmins', email));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `allowedAdmins/${email}`);
  }
}

export function subscribeAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogle(): Promise<User> {
  const res = await signInWithPopup(auth, googleProvider);
  return res.user;
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  const res = await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
  return res.user;
}

export async function registerWithEmail(email: string, password: string): Promise<User> {
  const res = await createUserWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
  await sendEmailVerification(res.user);
  return res.user;
}

export async function sendPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim().toLowerCase());
}

export async function resendVerificationEmail(user: User): Promise<void> {
  await sendEmailVerification(user);
}

export async function refreshAuthUser(user: User): Promise<User> {
  await user.reload();
  return auth.currentUser ?? user;
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
}

export function mapAuthError(error: unknown): {
  message: string;
  needsProviderSetup?: boolean;
} {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/operation-not-allowed':
      return {
        message:
          'Kullanıcı adı/şifre girişi henüz Firebase panelinde etkinleştirilmemiş. Aşağıdaki bağlantıdan "E-posta/Şifre" seçeneğini açabilir veya şimdilik "Gmail ile Giriş Yap" düğmesini kullanabilirsiniz.',
        needsProviderSetup: true,
      };
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return {
        message:
          'Kullanıcı adı veya şifre hatalı. İlk kez şifreyle giriyorsanız "İlk Şifre Oluştur" sekmesini kullanın.',
      };
    case 'auth/email-already-in-use':
      return {
        message:
          'Bu hesap zaten kayıtlı. "Giriş Yap" sekmesinden mevcut şifrenizle giriş yapın veya "Şifre Sıfırla" seçeneğini kullanın.',
      };
    case 'auth/weak-password':
      return {
        message: 'Şifre en az 6 karakter olmalıdır.',
      };
    case 'auth/invalid-email':
      return {
        message: 'Lütfen geçerli bir kullanıcı adı veya e-posta adresi girin.',
      };
    case 'auth/too-many-requests':
      return {
        message:
          'Çok fazla hatalı deneme yapıldı. Lütfen birkaç dakika bekleyip tekrar deneyin.',
      };
    case 'auth/network-request-failed':
      return {
        message: 'İnternet bağlantısı kurulamadı. Bağlantınızı kontrol edip tekrar deneyin.',
      };
    case 'auth/unauthorized-domain':
      return {
        message:
          'Bu site adresi Firebase yetkili alan adları listesinde bulunmuyor. Firebase panelinden bu alan adını ekleyin.',
      };
    case 'auth/popup-blocked':
      return {
        message:
          'Tarayıcı açılır pencereyi engelledi. Açılır pencere izni verip tekrar deneyin.',
      };
    case 'auth/popup-closed-by-user':
      return {
        message: 'Giriş penceresi kapatıldı. Devam etmek için tekrar tıklayın.',
      };
    case 'auth/user-disabled':
      return {
        message: 'Bu hesap devre dışı bırakılmıştır.',
      };
    default:
      return {
        message:
          'Giriş işlemi tamamlanamadı. Bilgilerinizi kontrol edip tekrar deneyin.',
      };
  }
}

function sanitizeSlotPayload(slot: PersonnelSlot, uid: string) {
  return {
    ownerId: uid,
    slotNumber: Math.min(173, Math.max(1, Math.round(slot.slotNumber))),
    sectionId: slot.sectionId.slice(0, 48).replace(/[^a-zA-Z0-9_-]/g, '_') || 'pool',
    order: Math.min(500, Math.max(0, Math.round(slot.order))),
    fullName: slot.fullName.slice(0, 120),
    badgeNo: slot.badgeNo.slice(0, 40),
    rank: slot.rank.slice(0, 80),
    roleTitle: slot.roleTitle.slice(0, 100),
    phone: slot.phone.slice(0, 40),
    note: slot.note.slice(0, 300),
    hasPhoto: Boolean(slot.hasPhoto),
    freeX: Math.min(10000, Math.max(0, Math.round(slot.freeX))),
    freeY: Math.min(10000, Math.max(0, Math.round(slot.freeY))),
  };
}

export async function loadChartData(): Promise<{
  settings: ChartSettings;
  settingsExists: boolean;
  slots: PersonnelSlot[];
  photos: Record<string, PhotoRecord>;
}> {
  const defaultSettings: ChartSettings = {
    mode: 'free',
    leftCrestUrl: '',
    rightCrestUrl: '',
    lastSavedLabel: formatTimeNow(),
  };

  let settings: ChartSettings = { ...defaultSettings };
  let settingsExists = false;

  try {
    const settingsSnap = await getDoc(doc(db, 'settings', 'main'));
    if (settingsSnap.exists()) {
      settingsExists = true;
      const data = settingsSnap.data();
      settings = {
        mode: data.mode === 'hierarchy' ? 'hierarchy' : 'free',
        leftCrestUrl: typeof data.leftCrestUrl === 'string' ? data.leftCrestUrl : '',
        rightCrestUrl: typeof data.rightCrestUrl === 'string' ? data.rightCrestUrl : '',
        lastSavedLabel:
          typeof data.lastSavedLabel === 'string' ? data.lastSavedLabel : formatTimeNow(),
      };
    }
  } catch (error) {
    if (isOfflineOrUnavailableError(error)) {
      const offlineErr = new Error('FIRESTORE_OFFLINE');
      (offlineErr as Error & { code?: string }).code = 'unavailable';
      throw offlineErr;
    }
    handleFirestoreError(error, OperationType.GET, 'settings/main');
  }

  const baseSlots = buildDefaultSlots();
  const baseMap = new Map(baseSlots.map((s) => [s.id, s]));

  try {
    const slotsQuery = query(collection(db, 'slots'), limit(200));
    const slotsSnap = await getDocs(slotsQuery);
    slotsSnap.forEach((d) => {
      const data = d.data();
      const existing = baseMap.get(d.id);
      if (existing) {
        baseMap.set(d.id, {
          ...existing,
          sectionId: typeof data.sectionId === 'string' ? data.sectionId : existing.sectionId,
          order: typeof data.order === 'number' ? data.order : existing.order,
          fullName: typeof data.fullName === 'string' ? data.fullName : '',
          badgeNo: typeof data.badgeNo === 'string' ? data.badgeNo : '',
          rank: typeof data.rank === 'string' ? data.rank : '',
          roleTitle: typeof data.roleTitle === 'string' ? data.roleTitle : '',
          phone: typeof data.phone === 'string' ? data.phone : '',
          note: typeof data.note === 'string' ? data.note : '',
          hasPhoto: Boolean(data.hasPhoto),
          freeX: typeof data.freeX === 'number' ? data.freeX : existing.freeX,
          freeY: typeof data.freeY === 'number' ? data.freeY : existing.freeY,
          isPersisted: true,
        });
      }
    });
  } catch (error) {
    if (isOfflineOrUnavailableError(error)) {
      const offlineErr = new Error('FIRESTORE_OFFLINE');
      (offlineErr as Error & { code?: string }).code = 'unavailable';
      throw offlineErr;
    }
    handleFirestoreError(error, OperationType.LIST, 'slots');
  }

  const photos: Record<string, PhotoRecord> = {};
  try {
    const photosQuery = query(collection(db, 'photos'), limit(200));
    const photosSnap = await getDocs(photosQuery);
    photosSnap.forEach((d) => {
      const data = d.data();
      if (typeof data.dataUrl === 'string' && data.dataUrl.startsWith('data:image/')) {
        photos[d.id] = {
          slotId: d.id,
          dataUrl: data.dataUrl,
          fileName: typeof data.fileName === 'string' ? data.fileName : '',
        };
      }
    });
  } catch (error) {
    if (isOfflineOrUnavailableError(error)) {
      const offlineErr = new Error('FIRESTORE_OFFLINE');
      (offlineErr as Error & { code?: string }).code = 'unavailable';
      throw offlineErr;
    }
    handleFirestoreError(error, OperationType.LIST, 'photos');
  }

  return {
    settings,
    settingsExists,
    slots: Array.from(baseMap.values()).sort((a, b) => a.slotNumber - b.slotNumber),
    photos,
  };
}

export async function saveSettings(
  uid: string,
  settings: ChartSettings,
  settingsExists: boolean
): Promise<void> {
  const ref = doc(db, 'settings', 'main');
  const lastSavedLabel = settings.lastSavedLabel.slice(0, 32);
  const leftCrestUrl = settings.leftCrestUrl.slice(0, 250000);
  const rightCrestUrl = settings.rightCrestUrl.slice(0, 250000);

  try {
    if (settingsExists) {
      await updateDoc(ref, {
        mode: settings.mode,
        leftCrestUrl,
        rightCrestUrl,
        lastSavedLabel,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        mode: settings.mode,
        leftCrestUrl,
        rightCrestUrl,
        lastSavedLabel,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      settingsExists ? OperationType.UPDATE : OperationType.CREATE,
      'settings/main'
    );
  }
}

export async function saveSlot(uid: string, slot: PersonnelSlot): Promise<void> {
  const ref = doc(db, 'slots', slot.id);
  const base = sanitizeSlotPayload(slot, uid);

  try {
    if (slot.isPersisted) {
      const { ownerId: _o, slotNumber: _sn, ...updatable } = base;
      await updateDoc(ref, {
        ...updatable,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...base,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      slot.isPersisted ? OperationType.UPDATE : OperationType.CREATE,
      `slots/${slot.id}`
    );
  }
}

export async function saveSlotsBatch(uid: string, slots: PersonnelSlot[]): Promise<void> {
  if (slots.length === 0) return;
  const chunkSize = 350;
  for (let i = 0; i < slots.length; i += chunkSize) {
    const chunk = slots.slice(i, i + chunkSize);
    const batch = writeBatch(db);
    chunk.forEach((slot) => {
      const ref = doc(db, 'slots', slot.id);
      const base = sanitizeSlotPayload(slot, uid);
      if (slot.isPersisted) {
        const { ownerId: _o, slotNumber: _sn, ...updatable } = base;
        batch.update(ref, {
          ...updatable,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(ref, {
          ...base,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    });
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'slots');
    }
  }
}

export async function savePhotoRecord(
  uid: string,
  slotId: string,
  dataUrl: string,
  fileName: string,
  photoExists: boolean
): Promise<void> {
  const ref = doc(db, 'photos', slotId);
  const safeUrl = dataUrl.slice(0, 200000);
  const safeName = fileName.slice(0, 160);

  try {
    if (photoExists) {
      await updateDoc(ref, {
        dataUrl: safeUrl,
        fileName: safeName,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        slotId,
        dataUrl: safeUrl,
        fileName: safeName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      photoExists ? OperationType.UPDATE : OperationType.CREATE,
      `photos/${slotId}`
    );
  }
}

export async function deletePhotoRecord(slotId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'photos', slotId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `photos/${slotId}`);
  }
}

export async function clearAllCloudData(): Promise<void> {
  try {
    const slotsSnap = await getDocs(query(collection(db, 'slots'), limit(200)));
    const photosSnap = await getDocs(query(collection(db, 'photos'), limit(200)));

    const refs = [
      ...slotsSnap.docs.map((d) => d.ref),
      ...photosSnap.docs.map((d) => d.ref),
    ];

    const chunkSize = 350;
    for (let i = 0; i < refs.length; i += chunkSize) {
      const batch = writeBatch(db);
      refs.slice(i, i + chunkSize).forEach((ref) => batch.delete(ref));
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'slots/photos');
  }
}
