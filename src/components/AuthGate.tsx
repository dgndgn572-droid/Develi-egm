import { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  MailCheck,
  RefreshCw,
  ShieldX,
  User as UserIcon,
} from 'lucide-react';
import { CopySiteLinkButton } from './CopySiteLinkButton';
import { PWAInstallButton } from './PWAInstallButton';
import {
  AUTHORIZED_OWNER_EMAIL,
  DEFAULT_LEFT_CREST,
  DEFAULT_RIGHT_CREST,
  FIREBASE_AUTH_PROVIDERS_URL,
  HEADER_CAPTION,
  HEADER_SUBTITLE,
  HEADER_TITLE,
  resolveUsernameToEmail,
} from '../constants/orgStructure';

type AuthMode = 'login' | 'register' | 'reset';

interface AuthGateProps {
  loading: boolean;
  unauthorizedUser: User | null;
  unverifiedUser: User | null;
  isSigningIn: boolean;
  notice: { message: string; type: 'error' | 'success'; needsProviderSetup?: boolean } | null;
  onClearNotice: () => void;
  onUsernameSignIn: (usernameOrEmail: string, password: string) => void;
  onUsernameRegister: (usernameOrEmail: string, password: string) => void;
  onPasswordReset: (usernameOrEmail: string) => void;
  onResendVerification: () => void;
  onRefreshVerification: () => void;
  onGoogleSignIn: () => void;
  onSignOut: () => void;
}

export function AuthGate({
  loading,
  unauthorizedUser,
  unverifiedUser,
  isSigningIn,
  notice,
  onClearNotice,
  onUsernameSignIn,
  onUsernameRegister,
  onPasswordReset,
  onResendVerification,
  onRefreshVerification,
  onGoogleSignIn,
  onSignOut,
}: AuthGateProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F6F9] px-6">
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-[#DDE3EC] border-t-[#0B2545] rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm font-medium text-[#4A5B73]">Oturum kontrol ediliyor...</p>
        </div>
      </div>
    );
  }

  const resolvedEmail = resolveUsernameToEmail(username);
  const showMappedPreview =
    username.trim().length > 0 && !username.trim().includes('@') && resolvedEmail.length > 0;

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setLocalError(null);
    onClearNotice();
    if (next === 'reset') {
      setPassword('');
      setConfirmPassword('');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    onClearNotice();

    const trimmedUser = username.trim();
    if (!trimmedUser) {
      setLocalError('Lütfen kullanıcı adınızı veya e-posta adresinizi girin.');
      return;
    }

    if (mode === 'reset') {
      onPasswordReset(trimmedUser);
      return;
    }

    if (password.length < 6) {
      setLocalError('Şifre en az 6 karakter olmalıdır.');
      return;
    }

    if (mode === 'register') {
      if (password !== confirmPassword) {
        setLocalError('Girdiğiniz şifreler birbiriyle eşleşmiyor.');
        return;
      }
      onUsernameRegister(trimmedUser, password);
      return;
    }

    onUsernameSignIn(trimmedUser, password);
  };

  const activeError = localError;

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F4F6F9] px-4 py-8">
      <div className="w-full max-w-lg bg-white border border-[#DDE3EC] rounded-lg overflow-hidden shadow-sm">
        <div className="bg-[#0B2545] px-8 py-6 text-white text-center border-b-2 border-[#B08D3B]">
          <div className="flex items-center justify-center gap-6 mb-4">
            <img
              src={DEFAULT_LEFT_CREST}
              alt="Kayseri İl Emniyet Müdürlüğü Arması"
              referrerPolicy="no-referrer"
              className="w-16 h-16 object-contain rounded-full bg-white p-1"
            />
            <img
              src={DEFAULT_RIGHT_CREST}
              alt="Türk Polisi EGM 1845 Arması"
              referrerPolicy="no-referrer"
              className="w-16 h-16 object-contain rounded-full bg-white p-1"
            />
          </div>
          <p className="text-xs tracking-wide text-[#CBD5E1] mb-1">{HEADER_SUBTITLE}</p>
          <h1 className="text-lg font-bold tracking-tight text-white">{HEADER_TITLE}</h1>
          <p className="text-xs text-[#E2E8F0] mt-1">{HEADER_CAPTION}</p>
        </div>

        <div className="px-6 sm:px-8 py-6 space-y-5">
          {unverifiedUser ? (
            <div className="text-center space-y-4">
              <div className="w-11 h-11 rounded-full bg-[#EFF4FA] text-[#0B2545] flex items-center justify-center mx-auto">
                <MailCheck className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#0F1E33] mb-1.5">
                  E-posta Doğrulaması Bekleniyor
                </h2>
                <p className="text-xs text-[#4A5B73] leading-relaxed">
                  Güvenlik nedeniyle{' '}
                  <span className="font-mono font-semibold text-[#0F1E33]">
                    {unverifiedUser.email}
                  </span>{' '}
                  adresine gönderilen doğrulama bağlantısına tıklayın, ardından aşağıdaki
                  düğmeyle devam edin.
                </p>
              </div>

              {notice && (
                <div
                  className={`px-3.5 py-2.5 text-xs font-medium rounded-md border ${
                    notice.type === 'success'
                      ? 'text-[#166534] bg-[#F0FDF4] border-[#BBF7D0]'
                      : 'text-[#B91C1C] bg-[#FEF2F2] border-[#FECACA]'
                  }`}
                >
                  {notice.message}
                </div>
              )}

              <div className="space-y-2">
                <button
                  type="button"
                  disabled={isSigningIn}
                  onClick={onRefreshVerification}
                  className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0B2545] rounded-md hover:bg-[#133A6A] transition-colors cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className="w-4 h-4" />
                  Doğruladım, Giriş Yap
                </button>
                <button
                  type="button"
                  disabled={isSigningIn}
                  onClick={onResendVerification}
                  className="inline-flex items-center justify-center gap-2 w-full py-2 px-4 text-xs font-semibold text-[#0B2545] bg-[#EFF4FA] border border-[#C3D3E8] rounded-md hover:bg-[#E1EAF5] transition-colors cursor-pointer disabled:opacity-50"
                >
                  Doğrulama E-postasını Tekrar Gönder
                </button>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center justify-center gap-2 w-full py-2 px-4 text-xs font-medium text-[#475569] bg-white border border-[#CFD8E3] rounded-md hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Çıkış Yap ve Başka Hesap Seç
                </button>
              </div>
            </div>
          ) : unauthorizedUser ? (
            <div className="text-center space-y-4">
              <div className="w-11 h-11 rounded-full bg-[#FEF2F2] text-[#B91C1C] flex items-center justify-center mx-auto">
                <ShieldX className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#0F1E33] mb-1.5">
                  Yetkisiz Hesap
                </h2>
                <p className="text-sm text-[#4A5B73] leading-relaxed">
                  Bu uygulama yalnızca yetkili hesaplara özeldir.{' '}
                  <span className="font-mono text-xs font-medium text-[#0F1E33]">
                    {unauthorizedUser.email}
                  </span>{' '}
                  hesabıyla şema verilerine erişim izniniz yoktur.
                </p>
              </div>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 text-sm font-semibold text-[#0B2545] bg-[#F4F6F9] border border-[#CFD8E3] rounded-md hover:bg-[#E8EDF4] transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Çıkış Yap ve Başka Hesap Seç
              </button>
            </div>
          ) : (
            <>
              {/* Mode Tabs */}
              <div
                className="grid grid-cols-3 gap-1 p-1 bg-[#F1F5F9] border border-[#E2E8F0] rounded-md"
                role="tablist"
                aria-label="Giriş yöntemi"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  onClick={() => switchMode('login')}
                  className={`py-1.5 px-2 text-xs font-semibold rounded transition-colors cursor-pointer ${
                    mode === 'login'
                      ? 'bg-white text-[#0B2545] shadow-xs border border-[#DDE3EC]'
                      : 'text-[#64748B] hover:text-[#0F1E33]'
                  }`}
                >
                  Giriş Yap
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'register'}
                  onClick={() => switchMode('register')}
                  className={`py-1.5 px-2 text-xs font-semibold rounded transition-colors cursor-pointer ${
                    mode === 'register'
                      ? 'bg-white text-[#0B2545] shadow-xs border border-[#DDE3EC]'
                      : 'text-[#64748B] hover:text-[#0F1E33]'
                  }`}
                >
                  İlk Şifre Oluştur
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'reset'}
                  onClick={() => switchMode('reset')}
                  className={`py-1.5 px-2 text-xs font-semibold rounded transition-colors cursor-pointer ${
                    mode === 'reset'
                      ? 'bg-white text-[#0B2545] shadow-xs border border-[#DDE3EC]'
                      : 'text-[#64748B] hover:text-[#0F1E33]'
                  }`}
                >
                  Şifre Sıfırla
                </button>
              </div>

              {/* Info Hint */}
              <div className="flex items-start gap-2.5 p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-md">
                <Lock className="w-4 h-4 text-[#0B2545] shrink-0 mt-0.5" />
                <p className="text-[11px] text-[#475569] leading-relaxed">
                  {mode === 'login' && (
                    <>
                      Yetkili <strong>kullanıcı adınızı</strong> (ör.{' '}
                      <span className="font-mono font-semibold text-[#0F1E33]">dgndgn572</span>{' '}
                      veya{' '}
                      <span className="font-mono font-semibold text-[#0F1E33]">develiemniyet</span>
                      ) ve şifrenizi girerek oturum açın.
                    </>
                  )}
                  {mode === 'register' && (
                    <>
                      İlk kez şifreyle giriş yapmak için yetkili kullanıcı adınızı (veya e-posta)
                      girip en az 6 karakterli bir şifre belirleyin. Ardından gelen e-postadaki
                      doğrulama bağlantısına tıklayın.
                    </>
                  )}
                  {mode === 'reset' && (
                    <>
                      Kullanıcı adınızı veya e-posta adresinizi girin; şifre sıfırlama bağlantısı
                      adresinize gönderilecektir (ana yönetici:{' '}
                      <span className="font-mono font-medium text-[#0F1E33]">
                        {AUTHORIZED_OWNER_EMAIL}
                      </span>
                      ).
                    </>
                  )}
                </p>
              </div>

              {/* Alerts */}
              {activeError && (
                <div className="flex items-start gap-2 px-3.5 py-2.5 text-xs font-medium text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-md">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{activeError}</span>
                </div>
              )}

              {notice && (
                <div
                  className={`px-3.5 py-2.5 text-xs rounded-md border space-y-2 ${
                    notice.type === 'success'
                      ? 'text-[#166534] bg-[#F0FDF4] border-[#BBF7D0]'
                      : notice.needsProviderSetup
                      ? 'text-[#92400E] bg-[#FFFBEB] border-[#FDE68A]'
                      : 'text-[#B91C1C] bg-[#FEF2F2] border-[#FECACA]'
                  }`}
                >
                  <div className="flex items-start gap-2 font-medium leading-relaxed">
                    {notice.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    )}
                    <span>{notice.message}</span>
                  </div>
                  {notice.needsProviderSetup && (
                    <a
                      href={FIREBASE_AUTH_PROVIDERS_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0B2545] underline underline-offset-2 hover:text-[#133A6A]"
                    >
                      Firebase E-posta/Şifre Ayarını Aç
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              )}

              {/* Username & Password Form */}
              <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
                <div>
                  <label
                    htmlFor="auth-username"
                    className="block text-xs font-semibold text-[#334155] mb-1"
                  >
                    Kullanıcı Adı veya E-posta
                  </label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-username"
                      type="text"
                      autoComplete="username"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Örn: develiemniyet veya dgndgn572"
                      className="w-full pl-9 pr-3 py-2.5 text-sm text-[#0F1E33] bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:border-[#0B2545]"
                    />
                  </div>
                  {showMappedPreview && (
                    <p className="mt-1 text-[11px] text-[#64748B]">
                      Eşleşen hesap:{' '}
                      <span className="font-mono font-medium text-[#0F1E33]">{resolvedEmail}</span>
                    </p>
                  )}
                </div>

                {mode !== 'reset' && (
                  <div>
                    <label
                      htmlFor="auth-password"
                      className="block text-xs font-semibold text-[#334155] mb-1"
                    >
                      Şifre
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={
                          mode === 'register' ? 'En az 6 karakter belirleyin' : 'Şifrenizi girin'
                        }
                        className="w-full pl-9 pr-10 py-2.5 text-sm text-[#0F1E33] bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:border-[#0B2545]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
                        className="p-1.5 text-[#64748B] hover:text-[#0B2545] absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {mode === 'register' && (
                  <div>
                    <label
                      htmlFor="auth-password-confirm"
                      className="block text-xs font-semibold text-[#334155] mb-1"
                    >
                      Şifre Tekrar
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="auth-password-confirm"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Şifrenizi tekrar girin"
                        className="w-full pl-9 pr-3 py-2.5 text-sm text-[#0F1E33] bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:border-[#0B2545]"
                      />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSigningIn}
                  className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0B2545] rounded-md hover:bg-[#133A6A] transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isSigningIn
                    ? 'İşlem yapılıyor...'
                    : mode === 'login'
                    ? 'Kullanıcı Adı ve Şifre ile Giriş Yap'
                    : mode === 'register'
                    ? 'Şifre Oluştur ve Doğrulama Gönder'
                    : 'Şifre Sıfırlama Bağlantısı Gönder'}
                </button>
              </form>

              {/* Divider + Gmail Fallback */}
              <div className="relative flex items-center py-0.5">
                <div className="flex-1 border-t border-[#E2E8F0]" />
                <span className="px-3 text-[11px] font-medium text-[#64748B] bg-white">
                  veya
                </span>
                <div className="flex-1 border-t border-[#E2E8F0]" />
              </div>

              <button
                type="button"
                onClick={onGoogleSignIn}
                disabled={isSigningIn}
                className="gsi-material-button"
              >
                <svg
                  version="1.1"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 48 48"
                  className="w-5 h-5 shrink-0"
                  aria-hidden="true"
                >
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                  <path fill="none" d="M0 0h48v48H0z" />
                </svg>
                <span>{isSigningIn ? 'Giriş yapılıyor...' : 'Gmail ile Giriş Yap'}</span>
              </button>
            </>
          )}

          {/* Always-visible copyable site link & PWA install */}
          <div className="pt-2 border-t border-[#EEF2F6] space-y-2.5">
            <CopySiteLinkButton variant="card" />
            <PWAInstallButton variant="auth" />
          </div>
        </div>
      </div>
    </div>
  );
}
