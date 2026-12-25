import type { DragEvent } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeftRight,
  Download,
  Image as ImageIcon,
  Images,
  LayoutGrid,
  LogOut,
  Move,
  Printer,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
  WifiOff,
  X,
} from 'lucide-react';
import { AdminManagementModal } from './components/AdminManagementModal';
import { AuthGate } from './components/AuthGate';
import { BulkPhotoModal } from './components/BulkPhotoModal';
import { ConfirmModal } from './components/ConfirmModal';
import { CopySiteLinkButton } from './components/CopySiteLinkButton';
import { EditSlotModal } from './components/EditSlotModal';
import { FreePlacementBoard } from './components/FreePlacementBoard';
import { HierarchyBoard } from './components/HierarchyBoard';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PoolSidebar } from './components/PoolSidebar';
import { PWAInstallButton } from './components/PWAInstallButton';
import {
  buildAutoFreeLayout,
  buildDefaultSlots,
  isSlotFilled,
  POOL_SECTION_ID,
  resolveUsernameToEmail,
  TOTAL_SLOTS,
} from './constants/orgStructure';
import {
  clearAllCloudData,
  deletePhotoRecord,
  isOfflineOrUnavailableError,
  loadChartData,
  logoutUser,
  mapAuthError,
  refreshAuthUser,
  registerWithEmail,
  resendVerificationEmail,
  resolveUserAccessRole,
  savePhotoRecord,
  saveSettings,
  saveSlot,
  saveSlotsBatch,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  subscribeAuth,
} from './lib/firebase';
import type {
  ChartBackupPayload,
  ChartSettings,
  PersonnelSlot,
  PhotoRecord,
  UserAccessRole,
  WorkspaceMode,
} from './types/org';
import { compressImageFile, formatTimeNow } from './utils/image';

interface ConfirmState {
  title: string;
  description: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => Promise<void> | void;
}

export default function App() {
  const [authLoading, setAuthLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [accessRole, setAccessRole] = useState<UserAccessRole>('unauthorized');
  const [unauthorizedUser, setUnauthorizedUser] = useState<User | null>(null);
  const [unverifiedUser, setUnverifiedUser] = useState<User | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<{
    message: string;
    type: 'error' | 'success';
    needsProviderSetup?: boolean;
  } | null>(null);

  const [dataLoading, setDataLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const settingsExistsRef = useRef(false);

  const [settings, setSettings] = useState<ChartSettings>({
    mode: 'free',
    leftCrestUrl: '',
    rightCrestUrl: '',
    lastSavedLabel: formatTimeNow(),
  });
  const [slots, setSlots] = useState<PersonnelSlot[]>(() => buildDefaultSlots());
  const [photos, setPhotos] = useState<Record<string, PhotoRecord>>({});

  const [searchQuery, setSearchQuery] = useState('');
  const [movingSlotId, setMovingSlotId] = useState<string | null>(null);
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  const [bulkPhotoOpen, setBulkPhotoOpen] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showMobilePool, setShowMobilePool] = useState(false);

  const isSuperAdmin = accessRole === 'superAdmin';
  const canEdit = accessRole === 'superAdmin' || accessRole === 'admin';

  const leftCrestInputRef = useRef<HTMLInputElement>(null);
  const rightCrestInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 4500);
  }, []);

  const applyAuthOutcome = useCallback(async (currentUser: User) => {
    const role = await resolveUserAccessRole(currentUser);
    if (role === 'unverified') {
      setUser(null);
      setUnverifiedUser(currentUser);
      setUnauthorizedUser(null);
      setAccessRole('unverified');
    } else if (role === 'unauthorized') {
      setUser(null);
      setUnverifiedUser(null);
      setUnauthorizedUser(currentUser);
      setAccessRole('unauthorized');
    } else {
      setUser(currentUser);
      setUnverifiedUser(null);
      setUnauthorizedUser(null);
      setAccessRole(role);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const unsub = subscribeAuth((currentUser) => {
      if (!currentUser) {
        if (!active) return;
        setUser(null);
        setAccessRole('unauthorized');
        setUnauthorizedUser(null);
        setUnverifiedUser(null);
        setAuthLoading(false);
        return;
      }

      setAuthLoading(true);
      applyAuthOutcome(currentUser).finally(() => {
        if (active) setAuthLoading(false);
      });
    });
    return () => {
      active = false;
      unsub();
    };
  }, [applyAuthOutcome]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setDataLoading(true);
    setLoadError(null);

    loadChartData()
      .then((loaded) => {
        if (!active) return;
        settingsExistsRef.current = loaded.settingsExists;
        setSettings(loaded.settings);
        setSlots(loaded.slots);
        setPhotos(loaded.photos);
        setLoadError(null);
      })
      .catch((err) => {
        if (!active) return;
        if (isOfflineOrUnavailableError(err)) {
          setLoadError(
            'Bulut veritabanına şu an ulaşılamıyor. İnternet bağlantınızı kontrol edip tekrar deneyin.'
          );
        } else {
          console.error(err);
          setLoadError('Veriler yüklenirken bir hata oluştu. Lütfen tekrar deneyin.');
        }
      })
      .finally(() => {
        if (active) setDataLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user, loadAttempt]);

  useEffect(() => {
    if (!user || !loadError) return;
    const handleOnline = () => {
      setLoadAttempt((n) => n + 1);
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [user, loadError]);

  // Escape cancels move mode or closes active modal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (confirmState) setConfirmState(null);
        else if (adminModalOpen) setAdminModalOpen(false);
        else if (editingSlotId) setEditingSlotId(null);
        else if (bulkPhotoOpen) setBulkPhotoOpen(false);
        else if (movingSlotId) setMovingSlotId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmState, adminModalOpen, editingSlotId, bulkPhotoOpen, movingSlotId]);

  const handleUsernameSignIn = async (usernameOrEmail: string, password: string) => {
    const email = resolveUsernameToEmail(usernameOrEmail);
    setIsSigningIn(true);
    setAuthNotice(null);
    try {
      const signedIn = await signInWithEmail(email, password);
      await applyAuthOutcome(signedIn);
    } catch (error: unknown) {
      const mapped = mapAuthError(error);
      setAuthNotice({
        message: mapped.message,
        type: 'error',
        needsProviderSetup: mapped.needsProviderSetup,
      });
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleUsernameRegister = async (usernameOrEmail: string, password: string) => {
    const email = resolveUsernameToEmail(usernameOrEmail);
    setIsSigningIn(true);
    setAuthNotice(null);
    try {
      const created = await registerWithEmail(email, password);
      setAuthNotice({
        message: `${email} adresine doğrulama bağlantısı gönderildi. Bağlantıya tıkladıktan sonra "Doğruladım, Giriş Yap" düğmesine basın.`,
        type: 'success',
      });
      await applyAuthOutcome(created);
    } catch (error: unknown) {
      const mapped = mapAuthError(error);
      setAuthNotice({
        message: mapped.message,
        type: 'error',
        needsProviderSetup: mapped.needsProviderSetup,
      });
    } finally {
      setIsSigningIn(false);
    }
  };

  const handlePasswordReset = async (usernameOrEmail: string) => {
    const email = resolveUsernameToEmail(usernameOrEmail);
    setIsSigningIn(true);
    setAuthNotice(null);
    try {
      await sendPasswordReset(email);
      setAuthNotice({
        message: `Eğer ${email} adresi sistemde kayıtlıysa şifre sıfırlama bağlantısı gönderildi. Gelen kutunuzu ve spam klasörünü kontrol edin.`,
        type: 'success',
      });
    } catch (error: unknown) {
      const mapped = mapAuthError(error);
      setAuthNotice({
        message: mapped.message,
        type: 'error',
        needsProviderSetup: mapped.needsProviderSetup,
      });
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleResendVerification = async () => {
    if (!unverifiedUser) return;
    setIsSigningIn(true);
    setAuthNotice(null);
    try {
      await resendVerificationEmail(unverifiedUser);
      setAuthNotice({
        message: `Doğrulama bağlantısı ${unverifiedUser.email} adresine tekrar gönderildi.`,
        type: 'success',
      });
    } catch (error: unknown) {
      const mapped = mapAuthError(error);
      setAuthNotice({
        message: mapped.message,
        type: 'error',
      });
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleRefreshVerification = async () => {
    if (!unverifiedUser) return;
    setIsSigningIn(true);
    setAuthNotice(null);
    try {
      const refreshed = await refreshAuthUser(unverifiedUser);
      if (!refreshed.emailVerified) {
        setAuthNotice({
          message:
            'E-posta henüz doğrulanmamış görünüyor. Lütfen e-postanızdaki bağlantıya tıklayıp birkaç saniye sonra tekrar deneyin.',
          type: 'error',
        });
      }
      await applyAuthOutcome(refreshed);
    } catch {
      setAuthNotice({
        message: 'Doğrulama durumu kontrol edilemedi. Lütfen tekrar deneyin.',
        type: 'error',
      });
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    setAuthNotice(null);
    try {
      const signedIn = await signInWithGoogle();
      await applyAuthOutcome(signedIn);
    } catch (error: unknown) {
      const mapped = mapAuthError(error);
      setAuthNotice({
        message: mapped.message,
        type: 'error',
      });
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await logoutUser();
    setUser(null);
    setAccessRole('unauthorized');
    setUnauthorizedUser(null);
    setUnverifiedUser(null);
    setAuthNotice(null);
    setSlots(buildDefaultSlots());
    setPhotos({});
    settingsExistsRef.current = false;
  };

  const persistSettings = useCallback(
    async (nextPartial: Partial<ChartSettings>, toastText?: string) => {
      if (!user) return;
      const nowLabel = formatTimeNow();
      const merged: ChartSettings = {
        ...settings,
        ...nextPartial,
        lastSavedLabel: nowLabel,
      };
      setSettings(merged);
      try {
        await saveSettings(user.uid, merged, settingsExistsRef.current);
        settingsExistsRef.current = true;
        if (toastText) showToast(toastText);
      } catch (err) {
        console.error(err);
        showToast('Ayarlar kaydedilirken hata oluştu.');
      }
    },
    [user, settings, showToast]
  );

  const touchLastSaved = useCallback(async () => {
    if (!user) return;
    const nowLabel = formatTimeNow();
    setSettings((prev) => ({ ...prev, lastSavedLabel: nowLabel }));
    try {
      await saveSettings(
        user.uid,
        { ...settings, lastSavedLabel: nowLabel },
        settingsExistsRef.current
      );
      settingsExistsRef.current = true;
    } catch (err) {
      console.error(err);
    }
  }, [user, settings]);

  const handleToggleMode = async (nextMode: WorkspaceMode) => {
    if (nextMode === settings.mode) return;
    if (!canEdit) {
      setSettings((prev) => ({ ...prev, mode: nextMode }));
      return;
    }
    await persistSettings(
      { mode: nextMode },
      nextMode === 'free' ? 'Serbest yerleştirme moduna geçildi.' : 'Şema düzenine geçildi.'
    );
  };

  const handleCrestUpload = async (side: 'left' | 'right', file: File) => {
    if (!file.type.startsWith('image/')) {
      showToast('Lütfen geçerli bir görsel dosyası seçin.');
      return;
    }
    try {
      const dataUrl = await compressImageFile(file, {
        maxWidth: 260,
        maxHeight: 260,
        quality: 0.85,
        maxBytes: 240000,
        format: 'image/png',
      });
      await persistSettings(
        side === 'left' ? { leftCrestUrl: dataUrl } : { rightCrestUrl: dataUrl },
        side === 'left' ? 'Sol arma güncellendi.' : 'Sağ arma güncellendi.'
      );
    } catch {
      showToast('Arma görseli yüklenemedi.');
    }
  };

  const handleResetCrests = () => {
    setConfirmState({
      title: 'Armaları Sıfırla',
      description: 'Özel yüklenen sol ve sağ armalar kaldırılarak varsayılan Kayseri İl Emniyet Müdürlüğü ve EGM 1845 armalarına dönülsün mü?',
      confirmLabel: 'Armaları Sıfırla',
      onConfirm: async () => {
        setConfirmState(null);
        await persistSettings(
          { leftCrestUrl: '', rightCrestUrl: '' },
          'Armalar varsayılana sıfırlandı.'
        );
      },
    });
  };

  const swapTwoSlots = useCallback(
    async (sourceId: string, targetId: string) => {
      if (!user || !canEdit || sourceId === targetId) return;
      const source = slots.find((s) => s.id === sourceId);
      const target = slots.find((s) => s.id === targetId);
      if (!source || !target) return;

      const updatedSource: PersonnelSlot = {
        ...source,
        sectionId: target.sectionId,
        order: target.order,
        freeX: target.freeX,
        freeY: target.freeY,
      };
      const updatedTarget: PersonnelSlot = {
        ...target,
        sectionId: source.sectionId,
        order: source.order,
        freeX: source.freeX,
        freeY: source.freeY,
      };

      setSlots((prev) =>
        prev.map((s) => {
          if (s.id === updatedSource.id) return updatedSource;
          if (s.id === updatedTarget.id) return updatedTarget;
          return s;
        })
      );

      setIsSaving(true);
      try {
        await saveSlotsBatch(user.uid, [updatedSource, updatedTarget]);
        setSlots((prev) =>
          prev.map((s) =>
            s.id === updatedSource.id || s.id === updatedTarget.id
              ? { ...s, isPersisted: true }
              : s
          )
        );
        await touchLastSaved();
        showToast(`#${source.slotNumber} ile #${target.slotNumber} yer değiştirdi.`);
      } catch (err) {
        console.error(err);
        showToast('Yer değiştirme kaydedilemedi. Lütfen tekrar deneyin.');
      } finally {
        setIsSaving(false);
      }
    },
    [user, canEdit, slots, touchLastSaved, showToast]
  );

  const handleCardClick = (slot: PersonnelSlot) => {
    if (!canEdit) {
      showToast('Görüntüleme modundasınız (düzenleme yetkiniz yok).');
      return;
    }
    if (movingSlotId) {
      if (movingSlotId === slot.id) {
        setMovingSlotId(null);
        return;
      }
      const fromId = movingSlotId;
      setMovingSlotId(null);
      void swapTwoSlots(fromId, slot.id);
      return;
    }
    setEditingSlotId(slot.id);
  };

  const handleStartMove = (slot: PersonnelSlot) => {
    if (!canEdit) return;
    setMovingSlotId((prev) => (prev === slot.id ? null : slot.id));
  };

  const handleDragStart = (slot: PersonnelSlot, e: DragEvent<HTMLDivElement>) => {
    e.dataTransfer.setData('text/plain', slot.id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDropOnSlot = (targetSlot: PersonnelSlot, e: DragEvent<HTMLDivElement>) => {
    const sourceId = e.dataTransfer.getData('text/plain');
    if (!sourceId || sourceId === targetSlot.id) return;
    void swapTwoSlots(sourceId, targetSlot.id);
  };

  const handleDropOnUnit = (unitId: string, e: DragEvent<HTMLElement>) => {
    const sourceId = e.dataTransfer.getData('text/plain');
    if (!sourceId) return;
    const source = slots.find((s) => s.id === sourceId);
    if (!source || source.sectionId === unitId) return;

    const unitSlots = slots.filter((s) => s.sectionId === unitId);
    const emptyTarget = unitSlots.find((s) => !isSlotFilled(s));
    if (emptyTarget) {
      void swapTwoSlots(source.id, emptyTarget.id);
    }
  };

  const handleDropIntoPool = (e: DragEvent<HTMLElement>) => {
    const sourceId = e.dataTransfer.getData('text/plain');
    if (!sourceId) return;
    const source = slots.find((s) => s.id === sourceId);
    if (!source || source.sectionId === POOL_SECTION_ID) return;

    const poolEmpty = slots.find((s) => s.sectionId === POOL_SECTION_ID && !isSlotFilled(s));
    const poolAny = poolEmpty ?? slots.find((s) => s.sectionId === POOL_SECTION_ID);
    if (poolAny) {
      setMovingSlotId(null);
      void swapTwoSlots(source.id, poolAny.id);
    }
  };

  const handleMovePositionCommit = async (slotId: string, x: number, y: number) => {
    if (!user || !canEdit) return;
    const current = slots.find((s) => s.id === slotId);
    if (!current) return;
    if (current.freeX === x && current.freeY === y) return;

    const updated: PersonnelSlot = { ...current, freeX: x, freeY: y };
    setSlots((prev) => prev.map((s) => (s.id === slotId ? updated : s)));
    setIsSaving(true);
    try {
      await saveSlot(user.uid, updated);
      setSlots((prev) =>
        prev.map((s) => (s.id === slotId ? { ...s, isPersisted: true } : s))
      );
      await touchLastSaved();
    } catch (err) {
      console.error(err);
      showToast('Konum kaydedilemedi. Lütfen tekrar deneyin.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAutoArrange = async () => {
    if (!user) return;
    const { positions } = buildAutoFreeLayout();
    const changed: PersonnelSlot[] = [];

    const nextSlots = slots.map((slot) => {
      if (slot.sectionId === POOL_SECTION_ID) return slot;
      const defaultPos = positions[slot.id];
      if (!defaultPos) return slot;
      if (slot.freeX === defaultPos.x && slot.freeY === defaultPos.y) return slot;
      const updated = { ...slot, freeX: defaultPos.x, freeY: defaultPos.y };
      changed.push(updated);
      return updated;
    });

    if (changed.length === 0) {
      showToast('Kartlar zaten hizalı durumda.');
      return;
    }

    setSlots(nextSlots);
    setIsSaving(true);
    try {
      await saveSlotsBatch(user.uid, changed);
      const changedIds = new Set(changed.map((c) => c.id));
      setSlots((prev) =>
        prev.map((s) => (changedIds.has(s.id) ? { ...s, isPersisted: true } : s))
      );
      await touchLastSaved();
      showToast('Kartlar otomatik hizalandı.');
    } catch (err) {
      console.error(err);
      showToast('Hizalama kaydedilemedi. Lütfen tekrar deneyin.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveSlot = async (
    updated: PersonnelSlot,
    photoChange: { type: 'keep' } | { type: 'remove' } | { type: 'set'; dataUrl: string; fileName: string }
  ) => {
    if (!user) return;
    setIsSaving(true);
    try {
      if (photoChange.type === 'set') {
        const existed = Boolean(photos[updated.id]);
        await savePhotoRecord(
          user.uid,
          updated.id,
          photoChange.dataUrl,
          photoChange.fileName,
          existed
        );
        setPhotos((prev) => ({
          ...prev,
          [updated.id]: {
            slotId: updated.id,
            dataUrl: photoChange.dataUrl,
            fileName: photoChange.fileName,
          },
        }));
      } else if (photoChange.type === 'remove') {
        if (photos[updated.id]) {
          await deletePhotoRecord(updated.id);
        }
        setPhotos((prev) => {
          const copy = { ...prev };
          delete copy[updated.id];
          return copy;
        });
      }

      await saveSlot(user.uid, updated);
      setSlots((prev) =>
        prev.map((s) => (s.id === updated.id ? { ...updated, isPersisted: true } : s))
      );
      await touchLastSaved();
      setEditingSlotId(null);
      showToast(`Kutu #${updated.slotNumber} kaydedildi.`);
    } catch (err) {
      console.error(err);
      showToast('Kutu bilgileri kaydedilemedi. Lütfen tekrar deneyin.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleClearSingleSlot = (slot: PersonnelSlot) => {
    setConfirmState({
      title: `Kutu #${slot.slotNumber} Bilgilerini Temizle`,
      description: 'Bu kutudaki personel bilgileri ve fotoğraf kaldırılsın mı? Kutu mevcut biriminde boş olarak kalacaktır.',
      confirmLabel: 'Kutuyu Boşalt',
      danger: true,
      onConfirm: async () => {
        setConfirmState(null);
        await handleSaveSlot(
          {
            ...slot,
            fullName: '',
            badgeNo: '',
            rank: '',
            roleTitle: '',
            phone: '',
            note: '',
            hasPhoto: false,
          },
          { type: 'remove' }
        );
      },
    });
  };

  const handleBulkPhotosApply = async (
    items: Array<{ slotId: string; dataUrl: string; fileName: string }>
  ) => {
    if (!user || items.length === 0) return;
    setIsSaving(true);
    try {
      const updatedSlots: PersonnelSlot[] = [];
      const nextPhotos = { ...photos };

      for (const item of items) {
        const existed = Boolean(nextPhotos[item.slotId]);
        await savePhotoRecord(user.uid, item.slotId, item.dataUrl, item.fileName, existed);
        nextPhotos[item.slotId] = {
          slotId: item.slotId,
          dataUrl: item.dataUrl,
          fileName: item.fileName,
        };
        const target = slots.find((s) => s.id === item.slotId);
        if (target) {
          updatedSlots.push({ ...target, hasPhoto: true });
        }
      }

      if (updatedSlots.length > 0) {
        await saveSlotsBatch(user.uid, updatedSlots);
      }

      const updatedIds = new Set(updatedSlots.map((u) => u.id));
      setPhotos(nextPhotos);
      setSlots((prev) =>
        prev.map((s) => (updatedIds.has(s.id) ? { ...s, hasPhoto: true, isPersisted: true } : s))
      );
      await touchLastSaved();
      showToast(`${items.length} fotoğraf başarıyla yüklendi.`);
    } catch (err) {
      console.error(err);
      showToast('Toplu fotoğraf yükleme sırasında hata oluştu.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDownloadJson = () => {
    const payload: ChartBackupPayload = {
      app: 'develi-sukru-kose-teskilat-semasi',
      version: 1,
      exportedAt: new Date().toISOString(),
      settings,
      slots: slots.map(({ isPersisted: _p, ...rest }) => rest),
      photos: Object.fromEntries(
        Object.entries(photos).map(([k, v]) => [k, { dataUrl: v.dataUrl, fileName: v.fileName }])
      ),
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `develi-polis-teskilat-semasi-${dateStamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('JSON yedeği indirildi.');
  };

  const handleJsonFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user) return;

    try {
      const raw = await file.text();
      const parsed = JSON.parse(raw) as Partial<ChartBackupPayload>;
      if (!Array.isArray(parsed.slots) || parsed.slots.length === 0) {
        showToast('Geçersiz JSON yedek dosyası.');
        return;
      }

      setConfirmState({
        title: 'JSON Yedeğini Yükle',
        description: `Seçilen yedek dosyasında ${parsed.slots.length} kutu bulunuyor. Mevcut şema verileri bu yedek ile güncellensin mi?`,
        confirmLabel: 'Yedeği Yükle',
        onConfirm: async () => {
          setConfirmState(null);
          setIsSaving(true);
          try {
            const base = buildDefaultSlots();
            const baseMap = new Map(base.map((s) => [s.id, s]));
            const incomingPhotos = parsed.photos ?? {};

            const mergedSlots: PersonnelSlot[] = [];
            parsed.slots?.forEach((item) => {
              const target = baseMap.get(item.id);
              if (!target) return;
              const existingCurrent = slots.find((s) => s.id === item.id);
              mergedSlots.push({
                ...target,
                sectionId: typeof item.sectionId === 'string' ? item.sectionId : target.sectionId,
                order: typeof item.order === 'number' ? item.order : target.order,
                fullName: typeof item.fullName === 'string' ? item.fullName.slice(0, 120) : '',
                badgeNo: typeof item.badgeNo === 'string' ? item.badgeNo.slice(0, 40) : '',
                rank: typeof item.rank === 'string' ? item.rank.slice(0, 80) : '',
                roleTitle: typeof item.roleTitle === 'string' ? item.roleTitle.slice(0, 100) : '',
                phone: typeof item.phone === 'string' ? item.phone.slice(0, 40) : '',
                note: typeof item.note === 'string' ? item.note.slice(0, 300) : '',
                hasPhoto: Boolean(incomingPhotos[item.id]?.dataUrl),
                freeX: typeof item.freeX === 'number' ? item.freeX : target.freeX,
                freeY: typeof item.freeY === 'number' ? item.freeY : target.freeY,
                isPersisted: Boolean(existingCurrent?.isPersisted),
              });
            });

            const filledOrMoved = mergedSlots.filter((s) => {
              const def = baseMap.get(s.id);
              return (
                isSlotFilled(s) ||
                (def &&
                  (def.sectionId !== s.sectionId ||
                    def.freeX !== s.freeX ||
                    def.freeY !== s.freeY))
              );
            });

            if (filledOrMoved.length > 0) {
              await saveSlotsBatch(user.uid, filledOrMoved);
            }

            const nextPhotos: Record<string, PhotoRecord> = { ...photos };
            for (const [slotId, p] of Object.entries(incomingPhotos)) {
              if (
                /^slot_[0-9]+$/.test(slotId) &&
                p?.dataUrl &&
                p.dataUrl.startsWith('data:image/') &&
                p.dataUrl.length <= 200000
              ) {
                const existed = Boolean(nextPhotos[slotId]);
                await savePhotoRecord(user.uid, slotId, p.dataUrl, p.fileName || slotId, existed);
                nextPhotos[slotId] = {
                  slotId,
                  dataUrl: p.dataUrl,
                  fileName: p.fileName || slotId,
                };
              }
            }

            if (parsed.settings) {
              const safeLeft =
                typeof parsed.settings.leftCrestUrl === 'string' &&
                (parsed.settings.leftCrestUrl === '' ||
                  parsed.settings.leftCrestUrl.startsWith('data:image/'))
                  ? parsed.settings.leftCrestUrl
                  : '';
              const safeRight =
                typeof parsed.settings.rightCrestUrl === 'string' &&
                (parsed.settings.rightCrestUrl === '' ||
                  parsed.settings.rightCrestUrl.startsWith('data:image/'))
                  ? parsed.settings.rightCrestUrl
                  : '';
              await persistSettings({
                mode: parsed.settings.mode === 'hierarchy' ? 'hierarchy' : 'free',
                leftCrestUrl: safeLeft,
                rightCrestUrl: safeRight,
              });
            } else {
              await touchLastSaved();
            }

            const reloaded = await loadChartData();
            settingsExistsRef.current = reloaded.settingsExists;
            setSettings(reloaded.settings);
            setSlots(reloaded.slots);
            setPhotos(reloaded.photos);
            showToast('JSON yedeği başarıyla yüklendi.');
          } catch (err) {
            console.error(err);
            showToast('JSON yedeği yüklenirken hata oluştu.');
          } finally {
            setIsSaving(false);
          }
        },
      });
    } catch {
      showToast('JSON dosyası okunamadı.');
    }
  };

  const handleClearAll = () => {
    setConfirmState({
      title: 'Tümünü Temizle',
      description: '173 kutudaki tüm personel bilgileri, yüklenen fotoğraflar ve özel konumlar kalıcı olarak silinecektir. Bu işlem geri alınamaz. Devam etmek istiyor musunuz?',
      confirmLabel: 'Tümünü Temizle',
      danger: true,
      onConfirm: async () => {
        if (!user) return;
        setConfirmState(null);
        setIsSaving(true);
        try {
          await clearAllCloudData();
          setSlots(buildDefaultSlots());
          setPhotos({});
          setMovingSlotId(null);
          await touchLastSaved();
          showToast('Tüm kutular temizlendi.');
        } catch (err) {
          console.error(err);
          showToast('Kutular temizlenirken hata oluştu.');
        } finally {
          setIsSaving(false);
        }
      },
    });
  };

  const filledCount = useMemo(() => slots.filter(isSlotFilled).length, [slots]);
  const photoCount = useMemo(() => Object.keys(photos).length, [photos]);
  const poolSlots = useMemo(
    () =>
      slots
        .filter((s) => s.sectionId === POOL_SECTION_ID)
        .sort((a, b) => a.order - b.order || a.slotNumber - b.slotNumber),
    [slots]
  );

  const editingSlot = useMemo(
    () => slots.find((s) => s.id === editingSlotId) ?? null,
    [slots, editingSlotId]
  );

  const movingSlot = useMemo(
    () => slots.find((s) => s.id === movingSlotId) ?? null,
    [slots, movingSlotId]
  );

  if (authLoading || !user) {
    return (
      <AuthGate
        loading={authLoading}
        unauthorizedUser={unauthorizedUser}
        unverifiedUser={unverifiedUser}
        isSigningIn={isSigningIn}
        notice={authNotice}
        onClearNotice={() => setAuthNotice(null)}
        onUsernameSignIn={(u, p) => void handleUsernameSignIn(u, p)}
        onUsernameRegister={(u, p) => void handleUsernameRegister(u, p)}
        onPasswordReset={(u) => void handlePasswordReset(u)}
        onResendVerification={() => void handleResendVerification()}
        onRefreshVerification={() => void handleRefreshVerification()}
        onGoogleSignIn={() => void handleGoogleSignIn()}
        onSignOut={() => void handleSignOut()}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F9]">
      {/* Hidden File Inputs */}
      <input
        ref={leftCrestInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) void handleCrestUpload('left', f);
        }}
      />
      <input
        ref={rightCrestInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) void handleCrestUpload('right', f);
        }}
      />
      <input
        ref={jsonInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={handleJsonFileSelected}
      />

      {/* Top Bar (3-zone institutional contract) */}
      <header className="no-print bg-[#0B2545] text-white border-b-2 border-[#B08D3B]">
        <div className="max-w-[1800px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-6">
          <h1 className="text-sm sm:text-base font-bold tracking-tight whitespace-nowrap shrink-0 truncate">
            Develi Şükrü Köse Polis Merkez Amirliği
          </h1>

          <div className="hidden md:flex items-center gap-2 text-xs text-[#E2E8F0] tabular-nums whitespace-nowrap shrink-0">
            <span>
              Dolu: <strong className="font-mono text-white">{filledCount}</strong> / {TOTAL_SLOTS}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Fotoğraf: <strong className="font-mono text-white">{photoCount}</strong>
            </span>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-white/10 border border-white/20 rounded-md hover:bg-white/20 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            Çıkış Yap
          </button>
        </div>
      </header>

      {/* Workspace Action Toolbar */}
      <div className="no-print bg-white border-b border-[#DDE3EC]">
        <div className="max-w-[1800px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {canEdit && (
              <button
                type="button"
                onClick={() => setBulkPhotoOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0B2545] rounded-md hover:bg-[#133A6A] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Images className="w-3.5 h-3.5" />
                Toplu Fotoğraf Yükle
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                void handleToggleMode(settings.mode === 'free' ? 'hierarchy' : 'free')
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B2545] bg-[#EFF4FA] border border-[#C3D3E8] rounded-md hover:bg-[#E1EAF5] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {settings.mode === 'free' ? (
                <>
                  <Move className="w-3.5 h-3.5" />
                  Mod: Serbest Yerleştirme
                </>
              ) : (
                <>
                  <LayoutGrid className="w-3.5 h-3.5" />
                  Mod: Şema Düzeni
                </>
              )}
            </button>

            {canEdit && (
              <>
                <button
                  type="button"
                  onClick={() => leftCrestInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#334155] bg-white border border-[#CFD8E3] rounded-md hover:bg-[#F8FAFC] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  Sol Arma
                </button>

                <button
                  type="button"
                  onClick={() => rightCrestInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#334155] bg-white border border-[#CFD8E3] rounded-md hover:bg-[#F8FAFC] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  Sağ Arma
                </button>

                <button
                  type="button"
                  onClick={handleResetCrests}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#334155] bg-white border border-[#CFD8E3] rounded-md hover:bg-[#F8FAFC] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Armaları Sıfırla
                </button>
              </>
            )}

            {!canEdit && (
              <span className="text-xs font-medium text-[#64748B] px-2">
                Salt Okunur Görünüm
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {isSuperAdmin && (
              <button
                type="button"
                onClick={() => setAdminModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-[#0B2545] bg-[#EFF4FA] border border-[#C3D3E8] rounded-md hover:bg-[#E1EAF5] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Yetkililer
              </button>
            )}

            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#334155] bg-white border border-[#CFD8E3] rounded-md hover:bg-[#F8FAFC] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              JSON İndir
            </button>

            {canEdit && (
              <button
                type="button"
                onClick={() => jsonInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#334155] bg-white border border-[#CFD8E3] rounded-md hover:bg-[#F8FAFC] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Upload className="w-3.5 h-3.5" />
                JSON Yükle
              </button>
            )}

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#334155] bg-white border border-[#CFD8E3] rounded-md hover:bg-[#F8FAFC] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              Yazdır / PDF
            </button>

            {canEdit && (
              <button
                type="button"
                onClick={handleClearAll}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#B91C1C] bg-white border border-[#FECACA] rounded-md hover:bg-[#FEF2F2] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Tümünü Temizle
              </button>
            )}

            <CopySiteLinkButton
              variant="toolbar"
              onCopied={() => showToast('Site adresi kopyalandı. Başka cihaza gönderebilirsiniz.')}
            />

            <PWAInstallButton variant="toolbar" />
          </div>
        </div>

        {/* Mobile Counters & Pool Toggle */}
        <div className="md:hidden px-4 py-2 border-t border-[#EEF2F6] flex items-center justify-between text-xs text-[#475569]">
          <span className="tabular-nums">
            Dolu: <strong className="font-mono text-[#0F1E33]">{filledCount}</strong> / {TOTAL_SLOTS} · Fotoğraf:{' '}
            <strong className="font-mono text-[#0F1E33]">{photoCount}</strong>
          </span>
          <button
            type="button"
            onClick={() => setShowMobilePool((v) => !v)}
            className="font-semibold text-[#0B2545] underline underline-offset-2 cursor-pointer"
          >
            {showMobilePool ? 'Havuzu Gizle' : `Havuz (${poolSlots.length})`}
          </button>
        </div>
      </div>

      {/* Tap-to-Move Active Banner */}
      {movingSlot && (
        <div className="no-print bg-[#FFFBEB] border-b border-[#FDE68A] px-4 py-2">
          <div className="max-w-[1800px] mx-auto flex items-center justify-between gap-3 text-xs text-[#92400E]">
            <div className="flex items-center gap-2">
              <ArrowLeftRight className="w-4 h-4 shrink-0" />
              <span>
                <strong className="font-mono">#{movingSlot.slotNumber}</strong>{' '}
                {movingSlot.fullName || 'Boş Kutu'} seçildi — yer değiştirmek için hedef kutuya dokunun.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setMovingSlotId(null)}
              className="inline-flex items-center gap-1 px-2.5 py-1 font-semibold bg-white border border-[#FCD34D] rounded hover:bg-[#FEF3C7] cursor-pointer whitespace-nowrap"
            >
              <X className="w-3.5 h-3.5" />
              İptal
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-[1800px] w-full mx-auto px-4 sm:px-6 py-4 print-only-full">
        {loadError && !dataLoading && (
          <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#FFFBEB] border border-[#FDE68A] rounded-lg text-xs text-[#92400E]">
            <div className="flex items-center gap-2">
              <WifiOff className="w-4 h-4 shrink-0" />
              <span className="font-medium">{loadError}</span>
            </div>
            <button
              type="button"
              onClick={() => setLoadAttempt((n) => n + 1)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold text-[#0B2545] bg-white border border-[#FCD34D] rounded-md hover:bg-[#FEF3C7] transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Tekrar Dene
            </button>
          </div>
        )}
        {dataLoading ? (
          <div className="bg-white border border-[#DDE3EC] rounded-lg p-12 text-center">
            <div className="w-8 h-8 border-2 border-[#DDE3EC] border-t-[#0B2545] rounded-full animate-spin mx-auto mb-3" />
            <p className="text-sm text-[#475569]">Teşkilat şeması yükleniyor...</p>
          </div>
        ) : (
          <div className="flex flex-col lg:flex-row gap-4 items-start">
            {/* Sidebar Pool */}
            <div className={`${showMobilePool ? 'block' : 'hidden'} lg:block w-full lg:w-auto shrink-0`}>
              <PoolSidebar
                poolSlots={poolSlots}
                photos={photos}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                movingSlotId={movingSlotId}
                onCardClick={handleCardClick}
                onStartMove={handleStartMove}
                onEditClick={(s) => {
                  if (canEdit) setEditingSlotId(s.id);
                }}
                onDragStart={handleDragStart}
                onDropOnSlot={handleDropOnSlot}
                onDropIntoPool={handleDropIntoPool}
              />
            </div>

            {/* Active Chart View */}
            <div className="flex-1 min-w-0 w-full">
              {settings.mode === 'free' ? (
                <FreePlacementBoard
                  slots={slots}
                  photos={photos}
                  leftCrestUrl={settings.leftCrestUrl}
                  rightCrestUrl={settings.rightCrestUrl}
                  searchQuery={searchQuery}
                  movingSlotId={movingSlotId}
                  onCardClick={handleCardClick}
                  onStartMove={handleStartMove}
                  onEditClick={(s) => {
                    if (canEdit) setEditingSlotId(s.id);
                  }}
                  onMovePositionCommit={handleMovePositionCommit}
                  onAutoArrange={() => void handleAutoArrange()}
                />
              ) : (
                <HierarchyBoard
                  slots={slots}
                  photos={photos}
                  leftCrestUrl={settings.leftCrestUrl}
                  rightCrestUrl={settings.rightCrestUrl}
                  searchQuery={searchQuery}
                  movingSlotId={movingSlotId}
                  onCardClick={handleCardClick}
                  onStartMove={handleStartMove}
                  onEditClick={(s) => {
                    if (canEdit) setEditingSlotId(s.id);
                  }}
                  onDragStart={handleDragStart}
                  onDropOnSlot={handleDropOnSlot}
                  onDropOnUnit={handleDropOnUnit}
                />
              )}
            </div>
          </div>
        )}
      </main>

      {/* Clean Institutional Footer */}
      <footer className="bg-white border-t border-[#DDE3EC] px-4 sm:px-6 py-3">
        <div className="max-w-[1800px] mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
          <span>Develi Şükrü Köse Polis Merkez Amirliği • 173 Kutu Teşkilat Şeması</span>
          <div className="flex items-center gap-3 tabular-nums">
            {isSaving && <span className="text-[#0B2545] font-medium">Kaydediliyor...</span>}
            {toast && <span className="text-[#0B2545] font-semibold">{toast}</span>}
            <span className="font-mono">Son kayıt: {settings.lastSavedLabel}</span>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <EditSlotModal
        slot={editingSlot}
        photo={editingSlot ? photos[editingSlot.id] : undefined}
        isSaving={isSaving}
        onSave={handleSaveSlot}
        onClearSlot={handleClearSingleSlot}
        onClose={() => setEditingSlotId(null)}
      />

      <BulkPhotoModal
        open={bulkPhotoOpen}
        slots={slots}
        onApply={handleBulkPhotosApply}
        onClose={() => setBulkPhotoOpen(false)}
      />

      <AdminManagementModal
        open={adminModalOpen && isSuperAdmin}
        superAdminUid={user.uid}
        onNotify={showToast}
        onClose={() => setAdminModalOpen(false)}
      />

      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title ?? ''}
        description={confirmState?.description ?? ''}
        confirmLabel={confirmState?.confirmLabel ?? 'Onayla'}
        danger={confirmState?.danger}
        onConfirm={() => {
          if (confirmState) void confirmState.onConfirm();
        }}
        onCancel={() => setConfirmState(null)}
      />

      <OfflineIndicator />
    </div>
  );
}
