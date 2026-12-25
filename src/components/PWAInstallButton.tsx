import { useState } from 'react';
import { Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'toolbar' | 'auth';
}

export function PWAInstallButton({ variant = 'toolbar' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className={
          variant === 'auth'
            ? 'mt-3 w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-[#0B2545] bg-[#F4F6F9] border border-[#CFD8E3] rounded-md hover:bg-[#E8EDF4] transition-colors cursor-pointer'
            : 'inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-[#0B2545] bg-[#FFFBEB] border border-[#FCD34D] rounded-md hover:bg-[#FEF3C7] transition-colors cursor-pointer whitespace-nowrap shrink-0'
        }
      >
        <Smartphone className="w-3.5 h-3.5 shrink-0" />
        <span>Telefona Kur</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E33]/50 backdrop-blur-[1px] px-4 no-print"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="w-full max-w-md bg-white border border-[#DDE3EC] rounded-lg shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 bg-[#0B2545] text-white border-b-2 border-[#B08D3B]">
              <h2 id="pwa-guide-title" className="text-sm font-bold">
                {isIOS ? 'iPhone / iPad Ana Ekrana Ekleme' : 'Android Telefona Uygulama Olarak Kurma'}
              </h2>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1 text-[#CBD5E1] hover:text-white rounded cursor-pointer"
                aria-label="Kapat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-sm text-[#334155] leading-relaxed">
              {isIOS ? (
                <ol className="list-decimal list-inside space-y-2 text-xs">
                  <li>Safari&apos;de alt araç çubuğundaki <strong>Paylaş</strong> simgesine dokunun.</li>
                  <li>Listede aşağı kaydırıp <strong>Ana Ekrana Ekle</strong> seçeneğine dokunun.</li>
                  <li>Sağ üstteki <strong>Ekle</strong> düğmesine basın; uygulama simgesi ana ekranınızda oluşur.</li>
                </ol>
              ) : (
                <>
                  <ol className="list-decimal list-inside space-y-2 text-xs">
                    <li>Uygulama bağlantısını telefonunuzda <strong>Google Chrome</strong> ile açın.</li>
                    <li>Sağ üstteki üç nokta (<strong>⋮</strong>) menüsüne dokunun.</li>
                    <li><strong>Uygulamayı yükle</strong> veya <strong>Ana ekrana ekle</strong> seçeneğini onaylayın.</li>
                  </ol>
                  <p className="text-xs text-[#64748B] pt-2 border-t border-[#EEF2F6]">
                    İsterseniz yayınlanan bağlantıyı <strong>pwabuilder.com</strong> adresine yapıştırıp imzalı Android <strong>APK</strong> paketi olarak da indirebilirsiniz.
                  </p>
                </>
              )}
            </div>

            <div className="px-5 py-3 bg-[#F8FAFC] border-t border-[#EEF2F6] flex justify-end">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0B2545] rounded-md hover:bg-[#133A6A] transition-colors cursor-pointer"
              >
                Anladım
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
