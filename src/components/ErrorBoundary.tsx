import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ShieldAlert, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    let readable = 'Beklenmeyen bir hata oluştu. Lütfen sayfayı yenileyin.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string };
      if (parsed?.error) {
        if (parsed.error.toLowerCase().includes('quota')) {
          readable = 'Günlük veritabanı kotası doldu. Kota yarın sıfırlanacaktır.';
        } else if (parsed.error.toLowerCase().includes('permission')) {
          readable = 'Bu işlem için yetkiniz bulunmuyor. Lütfen yetkili Google hesabınızla tekrar giriş yapın.';
        } else {
          readable = `İşlem sırasında bir hata oluştu: ${parsed.error}`;
        }
      }
    } catch {
      if (error.message) readable = error.message;
    }

    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F4F6F9] px-6">
          <div className="max-w-md w-full bg-white border border-[#DDE3EC] rounded-lg p-8 text-center">
            <div className="mx-auto mb-4 w-12 h-12 rounded-full bg-[#FEF2F2] text-[#B91C1C] flex items-center justify-center">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h1 className="text-lg font-bold text-[#0F1E33] mb-2">
              Uygulama Hatası
            </h1>
            <p className="text-sm text-[#4A5B73] mb-6 leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0B2545] rounded-md hover:bg-[#133A6A] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Sayfayı Yenile
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
