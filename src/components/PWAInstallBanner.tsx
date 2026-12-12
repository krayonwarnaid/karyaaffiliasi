import React, { useEffect, useState } from 'react';
import { Download, PlusSquare, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallBannerProps {
  view: 'landing' | 'workspace';
  isAdmin?: boolean;
}

export function PWAInstallBanner({ view, isAdmin = false }: PWAInstallBannerProps) {
  const { isInstallable, isInstalled, isIOS, isDismissed, install, dismiss } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    if (!showIOSGuide) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowIOSGuide(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showIOSGuide]);

  // Sembunyikan otomatis jika sudah berjalan dalam mode aplikasi standalone atau ditutup user
  if (isInstalled || isDismissed) return null;
  if (!isInstallable && !isIOS) return null;

  const handleActionClick = () => {
    if (isInstallable) {
      void install();
      return;
    }
    if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  const positionClass =
    view === 'workspace'
      ? isAdmin
        ? 'bottom-36 sm:bottom-5'
        : 'bottom-24 sm:bottom-5'
      : isAdmin
        ? 'bottom-16 sm:bottom-5'
        : 'bottom-4 sm:bottom-5';

  return (
    <>
      <div
        role="region"
        aria-label="Pasang aplikasi KaryaAfiliasi"
        className={`fixed inset-x-3 sm:inset-x-auto sm:right-5 ${positionClass} z-40 sm:w-[344px] bg-white/92 backdrop-blur-2xl border border-slate-200/85 rounded-2xl p-2.5 sm:p-3 shadow-[0_14px_40px_rgba(15,23,42,0.16)] flex items-center gap-2.5 sm:gap-3`}
      >
        <img
          src="/hero-mascot.png"
          alt="Ikon KaryaAfiliasi"
          className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl object-cover border border-slate-200/70 bg-slate-50 shrink-0"
        />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-slate-900 truncate">KaryaAfiliasi App</p>
          <button
            type="button"
            onClick={handleActionClick}
            className="mt-1 w-full inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[34px] rounded-xl bg-slate-900 hover:bg-slate-800 active:scale-[0.98] text-[10.5px] sm:text-[11px] font-semibold text-white transition-all cursor-pointer shadow-xs"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Pasang Aplikasi di HP (Layar Penuh)</span>
          </button>
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Tutup banner pasang aplikasi"
          className="self-start p-1 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-guide-title"
          onClick={() => setShowIOSGuide(false)}
          className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-slate-900/45 backdrop-blur-md p-4"
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-sm bg-white/95 backdrop-blur-2xl border border-white rounded-3xl p-5 sm:p-6 shadow-[0_24px_64px_rgba(15,23,42,0.24)]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src="/hero-mascot.png"
                  alt="Ikon KaryaAfiliasi"
                  className="w-11 h-11 rounded-2xl object-cover border border-slate-200/80 shrink-0"
                />
                <div className="min-w-0">
                  <h3
                    id="ios-install-guide-title"
                    className="text-sm sm:text-base font-bold text-slate-900 leading-snug"
                  >
                    Pasang di Layar Utama iPhone
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Buka KaryaAfiliasi layar penuh tanpa address bar
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Tutup panduan instalasi iPhone"
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ol className="mt-4 space-y-2.5 text-xs sm:text-sm text-slate-700">
              <li className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200/70">
                <span className="w-7 h-7 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  1
                </span>
                <p className="leading-relaxed">
                  Ketuk ikon{' '}
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                    <Share className="w-3.5 h-3.5 text-blue-600 inline" />
                    Bagikan (Share)
                  </span>{' '}
                  di bagian bawah layar Safari.
                </p>
              </li>
              <li className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200/70">
                <span className="w-7 h-7 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  2
                </span>
                <p className="leading-relaxed">
                  Pilih{' '}
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                    <PlusSquare className="w-3.5 h-3.5 text-slate-900 inline" />
                    &ldquo;Tambah ke Layar Utama&rdquo;
                  </span>{' '}
                  (<em>Add to Home Screen</em>), lalu ketuk <strong>Tambah</strong>.
                </p>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-2xl bg-slate-900 hover:bg-slate-800 active:scale-[0.98] text-xs sm:text-sm font-semibold text-white transition-all cursor-pointer"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
}
