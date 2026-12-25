import { useEffect, useState } from 'react';
import { ShieldCheck, Trash2, UserPlus, X } from 'lucide-react';
import { CopySiteLinkButton } from './CopySiteLinkButton';
import { AUTHORIZED_OWNER_EMAIL, BUILTIN_ADMIN_EMAILS } from '../constants/orgStructure';
import {
  addAllowedAdmin,
  loadAllowedAdmins,
  removeAllowedAdmin,
  updateAllowedAdmin,
} from '../lib/firebase';
import type { AdminEntryRole, AllowedAdmin } from '../types/org';

interface AdminManagementModalProps {
  open: boolean;
  superAdminUid: string;
  onNotify: (msg: string) => void;
  onClose: () => void;
}

const EMAIL_REGEX = /^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/;

export function AdminManagementModal({
  open,
  superAdminUid,
  onNotify,
  onClose,
}: AdminManagementModalProps) {
  const [admins, setAdmins] = useState<AllowedAdmin[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [labelInput, setLabelInput] = useState('');
  const [roleInput, setRoleInput] = useState<AdminEntryRole>('admin');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    setErrorMsg(null);
    loadAllowedAdmins()
      .then((rows) => {
        if (active) setAdmins(rows);
      })
      .catch(() => {
        if (active) setErrorMsg('Yetkili listesi yüklenemedi.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open]);

  if (!open) return null;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = emailInput.trim().toLowerCase();
    setErrorMsg(null);

    if (!EMAIL_REGEX.test(cleaned)) {
      setErrorMsg('Lütfen geçerli bir Gmail / e-posta adresi girin.');
      return;
    }
    if (
      cleaned === AUTHORIZED_OWNER_EMAIL.toLowerCase() ||
      BUILTIN_ADMIN_EMAILS.some((e) => e.toLowerCase() === cleaned)
    ) {
      setErrorMsg('Bu adres zaten sistemde yönetici olarak tanımlıdır.');
      return;
    }
    if (admins.some((a) => a.email === cleaned)) {
      setErrorMsg('Bu e-posta adresi zaten yetkili listesinde bulunuyor.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await addAllowedAdmin(superAdminUid, cleaned, labelInput, roleInput);
      setAdmins((prev) =>
        [...prev, created].sort((a, b) => a.email.localeCompare(b.email, 'tr'))
      );
      setEmailInput('');
      setLabelInput('');
      setRoleInput('admin');
      onNotify(`${created.email} yetkili olarak eklendi.`);
    } catch {
      setErrorMsg('Yetkili eklenirken hata oluştu.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRoleToggle = async (entry: AllowedAdmin) => {
    const nextRole: AdminEntryRole = entry.role === 'admin' ? 'viewer' : 'admin';
    try {
      await updateAllowedAdmin(entry.email, entry.label, nextRole);
      setAdmins((prev) =>
        prev.map((a) => (a.email === entry.email ? { ...a, role: nextRole } : a))
      );
      onNotify(
        `${entry.email} yetkisi "${nextRole === 'admin' ? 'Yönetici' : 'Görüntüleyici'}" olarak güncellendi.`
      );
    } catch {
      setErrorMsg('Yetki güncellenemedi.');
    }
  };

  const handleDelete = async (email: string) => {
    try {
      await removeAllowedAdmin(email);
      setAdmins((prev) => prev.filter((a) => a.email !== email));
      setPendingDelete(null);
      onNotify(`${email} yetkisi kaldırıldı.`);
    } catch {
      setErrorMsg('Yetkili kaldırılamadı.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E33]/50 backdrop-blur-[1px] px-4 py-6 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-modal-title"
    >
      <div className="w-full max-w-xl max-h-[88vh] flex flex-col bg-white border border-[#DDE3EC] rounded-lg shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 bg-[#0B2545] text-white border-b-2 border-[#B08D3B] shrink-0">
          <div>
            <h2 id="admin-modal-title" className="text-base font-bold">
              Yetkili Hesaplar (Admin Yönetimi)
            </h2>
            <p className="text-xs text-[#CBD5E1] mt-0.5">
              Yalnızca listedeki hesaplar kullanıcı adı/şifre veya Gmail ile giriş yapabilir.
            </p>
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

        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          <CopySiteLinkButton
            variant="card"
            onCopied={() => onNotify('Site adresi kopyalandı.')}
          />

          {/* Add Form */}
          <form onSubmit={handleAdd} className="space-y-3 p-4 bg-[#F8FAFC] border border-[#DDE3EC] rounded-md">
            <h3 className="text-xs font-bold text-[#0F1E33]">Yeni Gmail Hesabı Ekle</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label htmlFor="admin-email-input" className="block text-[11px] font-semibold text-[#475569] mb-1">
                  Gmail Adresi
                </label>
                <input
                  id="admin-email-input"
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="ornek@gmail.com"
                  className="w-full px-3 py-2 text-sm text-[#0F1E33] bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:border-[#0B2545]"
                />
              </div>

              <div>
                <label htmlFor="admin-label-input" className="block text-[11px] font-semibold text-[#475569] mb-1">
                  Ad / Görev (İsteğe Bağlı)
                </label>
                <input
                  id="admin-label-input"
                  type="text"
                  maxLength={80}
                  value={labelInput}
                  onChange={(e) => setLabelInput(e.target.value)}
                  placeholder="Örn: Amir Yardımcısı"
                  className="w-full px-3 py-2 text-sm text-[#0F1E33] bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:border-[#0B2545]"
                />
              </div>

              <div>
                <label htmlFor="admin-role-select" className="block text-[11px] font-semibold text-[#475569] mb-1">
                  Yetki Türü
                </label>
                <select
                  id="admin-role-select"
                  value={roleInput}
                  onChange={(e) => setRoleInput(e.target.value as AdminEntryRole)}
                  className="w-full px-3 py-2 text-sm text-[#0F1E33] bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:border-[#0B2545]"
                >
                  <option value="admin">Yönetici (Düzenleyebilir)</option>
                  <option value="viewer">Görüntüleyici (Salt Okunur)</option>
                </select>
              </div>
            </div>

            {errorMsg && (
              <p className="text-xs font-medium text-[#B91C1C]">{errorMsg}</p>
            )}

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B2545] rounded-md hover:bg-[#133A6A] transition-colors cursor-pointer disabled:opacity-50"
              >
                <UserPlus className="w-3.5 h-3.5" />
                {submitting ? 'Ekleniyor...' : 'Yetkili Ekle'}
              </button>
            </div>
          </form>

          {/* List */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-[#0F1E33]">Mevcut Yetkililer</h3>

            <div className="divide-y divide-[#EEF2F6] border border-[#DDE3EC] rounded-md">
              {/* Super Admin */}
              <div className="flex items-center justify-between gap-3 px-4 py-3 bg-[#F8FAFC]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <ShieldCheck className="w-4 h-4 text-[#0B2545] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-mono font-semibold text-[#0F1E33] truncate">
                      {AUTHORIZED_OWNER_EMAIL}
                    </p>
                    <p className="text-[11px] text-[#64748B]">Ana Yönetici (Kaldırılamaz)</p>
                  </div>
                </div>
                <span className="text-[11px] font-semibold text-[#0B2545] whitespace-nowrap">
                  Tam Yetki
                </span>
              </div>

              {/* Built-in Admins */}
              {BUILTIN_ADMIN_EMAILS.map((email) => (
                <div
                  key={email}
                  className="flex items-center justify-between gap-3 px-4 py-3 bg-[#F8FAFC]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ShieldCheck className="w-4 h-4 text-[#133A6A] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-mono font-semibold text-[#0F1E33] truncate">
                        {email}
                      </p>
                      <p className="text-[11px] text-[#64748B]">Yönetici (Sistemde Tanımlı)</p>
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold text-[#133A6A] whitespace-nowrap">
                    Düzenleyebilir
                  </span>
                </div>
              ))}

              {loading ? (
                <div className="px-4 py-6 text-center text-xs text-[#64748B]">
                  Liste yükleniyor...
                </div>
              ) : admins.length === 0 ? (
                <div className="px-4 py-6 text-center text-xs text-[#64748B]">
                  Henüz ek bir Gmail hesabı eklenmedi.
                </div>
              ) : (
                admins.map((entry) => (
                  <div
                    key={entry.email}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-white"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-mono font-semibold text-[#0F1E33] truncate">
                        {entry.email}
                      </p>
                      <p className="text-[11px] text-[#64748B] truncate">
                        {entry.label || 'Ek yetkili hesap'} ·{' '}
                        {entry.role === 'admin' ? 'Yönetici' : 'Görüntüleyici'}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleRoleToggle(entry)}
                        className="px-2.5 py-1 text-[11px] font-semibold text-[#0B2545] bg-[#EFF4FA] border border-[#C3D3E8] rounded hover:bg-[#E1EAF5] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {entry.role === 'admin' ? 'Salt Okunur Yap' : 'Yönetici Yap'}
                      </button>

                      {pendingDelete === entry.email ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => void handleDelete(entry.email)}
                            className="px-2.5 py-1 text-[11px] font-semibold text-white bg-[#B91C1C] rounded hover:bg-[#991B1B] cursor-pointer whitespace-nowrap"
                          >
                            Onayla
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDelete(null)}
                            className="px-2 py-1 text-[11px] font-medium text-[#475569] bg-[#F1F5F9] rounded hover:bg-[#E2E8F0] cursor-pointer"
                          >
                            Vazgeç
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPendingDelete(entry.email)}
                          className="p-1.5 text-[#64748B] hover:text-[#B91C1C] rounded cursor-pointer"
                          aria-label={`${entry.email} kaldır`}
                          title="Yetkiyi kaldır"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="px-6 py-3.5 bg-[#F8FAFC] border-t border-[#EEF2F6] flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-[#334155] bg-white border border-[#CBD5E1] rounded-md hover:bg-[#F1F5F9] transition-colors cursor-pointer"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>
  );
}
