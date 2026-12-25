import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Link2, Share2 } from 'lucide-react';
import { SHARED_APP_URL } from '../constants/orgStructure';

interface CopySiteLinkButtonProps {
  variant?: 'toolbar' | 'card';
  onCopied?: (url: string) => void;
}

function getShareableUrl(): string {
  if (typeof window === 'undefined') return SHARED_APP_URL;
  const { origin, hostname } = window.location;
  // On the private dev preview host, prefer the shared preview link when sending to other devices.
  if (hostname.startsWith('ais-dev-')) {
    return SHARED_APP_URL;
  }
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return SHARED_APP_URL;
  }
  return origin;
}

async function copyTextSafe(text: string): Promise<boolean> {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below for iframe / restricted browser contexts
    }
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', 'true');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.top = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function CopySiteLinkButton({
  variant = 'toolbar',
  onCopied,
}: CopySiteLinkButtonProps) {
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const timerRef = useRef<number | null>(null);

  const shareUrl = useMemo(() => getShareableUrl(), []);
  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    setCopyFailed(false);
    const ok = await copyTextSafe(shareUrl);
    if (ok) {
      setCopied(true);
      onCopied?.(shareUrl);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), 2500);
    } else {
      setCopyFailed(true);
    }
  };

  const handleShare = async () => {
    if (!canNativeShare) {
      await handleCopy();
      return;
    }
    try {
      await navigator.share({
        title: 'Develi Şükrü Köse Polis Merkez Amirliği',
        text: 'Personel Teşkilat Şeması bağlantısı:',
        url: shareUrl,
      });
    } catch {
      // User dismissed share sheet; ignore silently
    }
  };

  if (variant === 'toolbar') {
    return (
      <button
        type="button"
        onClick={() => void handleCopy()}
        title={`Site adresini kopyala: ${shareUrl}`}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
          copied
            ? 'text-[#166534] bg-[#F0FDF4] border-[#BBF7D0]'
            : 'text-[#0B2545] bg-[#EFF4FA] border-[#C3D3E8] hover:bg-[#E1EAF5]'
        }`}
      >
        {copied ? (
          <>
            <Check className="w-3.5 h-3.5" />
            Adres Kopyalandı
          </>
        ) : (
          <>
            <Copy className="w-3.5 h-3.5" />
            Site Adresini Kopyala
          </>
        )}
      </button>
    );
  }

  return (
    <div className="p-3 bg-[#F8FAFC] border border-[#DDE3EC] rounded-md space-y-2">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#334155]">
        <Link2 className="w-3.5 h-3.5 text-[#0B2545] shrink-0" />
        <span>Başka Cihazda Açmak İçin Site Adresi</span>
      </div>

      <div className="flex items-center gap-1.5">
        <input
          type="text"
          readOnly
          value={shareUrl}
          onFocus={(e) => e.currentTarget.select()}
          aria-label="Site adresi"
          className="flex-1 min-w-0 px-2.5 py-1.5 text-[11px] font-mono text-[#0F1E33] bg-white border border-[#CBD5E1] rounded focus:outline-none focus:border-[#0B2545]"
        />
        <button
          type="button"
          onClick={() => void handleCopy()}
          className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            copied
              ? 'text-[#166534] bg-[#F0FDF4] border-[#BBF7D0]'
              : 'text-white bg-[#0B2545] border-[#0B2545] hover:bg-[#133A6A]'
          }`}
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5" />
              Kopyalandı
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              Kopyala
            </>
          )}
        </button>

        {canNativeShare && (
          <button
            type="button"
            onClick={() => void handleShare()}
            aria-label="Bağlantıyı paylaş"
            title="WhatsApp, SMS veya e-posta ile paylaş"
            className="inline-flex items-center justify-center p-1.5 text-[#0B2545] bg-white border border-[#CBD5E1] rounded hover:bg-[#EFF4FA] transition-colors cursor-pointer shrink-0"
          >
            <Share2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {copyFailed && (
        <p className="text-[11px] text-[#B91C1C]">
          Otomatik kopyalanamadı. Yukarıdaki adrese tıklayıp seçerek kopyalayın.
        </p>
      )}
    </div>
  );
}
