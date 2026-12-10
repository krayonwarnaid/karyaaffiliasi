import React, { useState } from 'react';
import { Loader2, Sparkles, X } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
}

export function AuthModal({
  isOpen,
  onClose,
  title = 'Masuk ke KaryaAfiliasi',
  subtitle = 'Masuk sekali sentuh pakai akun Google untuk mulai membuat skrip jualan dan menyimpan riwayat kontenmu.',
}: AuthModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
        },
      });
      if (error) {
        setErrorMsg('Gagal membuka halaman masuk Google. Silakan coba beberapa saat lagi.');
        setIsLoading(false);
      }
    } catch {
      setErrorMsg('Koneksi sedang terganggu. Silakan coba klik sekali lagi.');
      setIsLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-md flex items-center justify-center p-4"
      onClick={() => {
        if (!isLoading) onClose();
      }}
    >
      <div
        className="w-full max-w-md bg-white/90 backdrop-blur-2xl border border-white rounded-3xl p-6 sm:p-7 shadow-[0_20px_60px_rgba(15,23,42,0.18)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold text-amber-900 bg-amber-100/85 border border-amber-200/70">
            <Sparkles className="w-3.5 h-3.5" />
            <span>3x Uji Coba Gratis Menanti</span>
          </span>
          <button
            type="button"
            disabled={isLoading}
            onClick={onClose}
            aria-label="Tutup jendela masuk"
            className="w-9 h-9 flex items-center justify-center rounded-full bg-slate-100/90 hover:bg-slate-200/80 text-slate-600 cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <h2
          id="auth-modal-title"
          className="font-display text-xl sm:text-2xl font-bold text-slate-900 tracking-tight mt-4"
        >
          {title}
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">{subtitle}</p>

        {errorMsg && (
          <div className="mt-4 p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs font-medium text-amber-900">
            {errorMsg}
          </div>
        )}

        <button
          type="button"
          disabled={isLoading}
          onClick={handleGoogleSignIn}
          className="mt-6 w-full min-h-[52px] px-5 bg-[#111827] hover:bg-slate-800 disabled:opacity-70 text-white text-sm font-semibold rounded-2xl active:scale-[0.98] transition-all flex items-center justify-center gap-3 cursor-pointer shadow-md"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              <span>Mengarahkan ke Google...</span>
            </>
          ) : (
            <>
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#EA4335"
                  d="M12 10.2v3.9h5.5c-.24 1.25-.96 2.31-2.05 3.02l3.31 2.57c1.93-1.78 3.04-4.4 3.04-7.52 0-.72-.06-1.41-.19-2.07H12z"
                />
                <path
                  fill="#34A853"
                  d="M12 22c2.7 0 4.97-.9 6.62-2.43l-3.31-2.57c-.9.6-2.06.96-3.31.96-2.55 0-4.71-1.72-5.48-4.03H3.1v2.64C4.74 19.83 8.11 22 12 22z"
                />
                <path
                  fill="#4A90E2"
                  d="M6.52 13.93A5.86 5.86 0 0 1 6.2 12c0-.67.12-1.32.32-1.93V7.43H3.1A9.97 9.97 0 0 0 2 12c0 1.61.39 3.13 1.1 4.57l3.42-2.64z"
                />
                <path
                  fill="#FBBC05"
                  d="M12 6.04c1.47 0 2.79.51 3.83 1.5l2.87-2.87C16.96 3.05 14.7 2 12 2 8.11 2 4.74 4.17 3.1 7.43l3.42 2.64C7.29 7.76 9.45 6.04 12 6.04z"
                />
              </svg>
              <span>Lanjutkan dengan Google</span>
            </>
          )}
        </button>

        <p className="text-[11px] text-slate-500 text-center mt-4 leading-relaxed">
          Tanpa kata sandi ribet &amp; tanpa kartu kredit. Akun langsung siap dipakai.
        </p>
      </div>
    </div>
  );
}
