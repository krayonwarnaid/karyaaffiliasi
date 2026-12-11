import React from 'react';
import { CheckCircle2, MessageCircle, Sparkles, ArrowRight } from 'lucide-react';
import type { SiteContent } from '../types';
import { DEFAULT_SITE_CONTENT, sanitizeSafeHttpUrl } from '../data/siteContent';

interface SuccessRedirectPageProps {
  siteContent?: SiteContent;
  userEmail?: string | null;
  onGoToDashboard: () => void;
}

export function SuccessRedirectPage({
  siteContent = DEFAULT_SITE_CONTENT,
  userEmail,
  onGoToDashboard,
}: SuccessRedirectPageProps) {
  const packageName = localStorage.getItem('pending_package_name') || 'Paket 30 Hari';
  const displayEmail = userEmail || localStorage.getItem('pending_user_email') || 'kreator@example.com';
  
  const rawWa = siteContent.support?.whatsappUrl || 'https://wa.me/6281234567890';
  const safeWaUrl = sanitizeSafeHttpUrl(rawWa) || 'https://wa.me/6281234567890';

  const waMessage = encodeURIComponent(
    `Halo Admin KaryaAfiliasi, saya sudah menyelesaikan pembayaran ${packageName}. Mohon bantu aktivasi akun saya dengan email: ${displayEmail}. Terima kasih!`
  );
  const whatsappFinalUrl = `${safeWaUrl}?text=${waMessage}`;

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-slate-950 via-purple-950 to-slate-900 flex items-center justify-center p-4 sm:p-6 select-none">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(168,85,247,0.15),transparent_50%)] pointer-events-none" />

      <div className="w-full max-w-md relative z-10 bg-white/95 backdrop-blur-2xl border border-white/80 rounded-3xl p-6 sm:p-8 shadow-[0_24px_64px_rgba(15,23,42,0.35)] flex flex-col items-center text-center animate-fadeIn">
        {/* Animated Check Icon */}
        <div className="relative mb-5">
          <div className="absolute inset-0 bg-emerald-400/30 blur-2xl rounded-full animate-pulse" />
          <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-lg shadow-emerald-500/30">
            <CheckCircle2 className="w-10 h-10 sm:w-12 sm:h-12 stroke-[2.5]" />
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 mb-2">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Pembayaran Berhasil</span>
        </span>

        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight leading-tight">
          Pembayaran Berhasil Diterima! 🎉
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
          Terima kasih telah bergabung menjadi Kreator Pro di KaryaAfiliasi.
        </p>

        {/* Summary Box */}
        <div className="w-full mt-6 p-4 rounded-2xl bg-slate-50/90 border border-slate-200/80 text-left flex flex-col gap-2.5">
          <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-200/60">
            <span className="text-slate-500 font-medium">Paket Dipilih:</span>
            <span className="font-bold text-purple-900">{packageName}</span>
          </div>
          <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-200/60">
            <span className="text-slate-500 font-medium">Email Akun:</span>
            <span className="font-bold text-slate-800 truncate max-w-[200px]" title={displayEmail}>{displayEmail}</span>
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed italic mt-0.5">
            *Masa aktif akun akan otomatis aktif atau dapat diverifikasi kilat melalui WhatsApp Admin di bawah ini.
          </p>
        </div>

        {/* CTA Buttons */}
        <div className="w-full mt-6 flex flex-col gap-3">
          <a
            href={whatsappFinalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[50px] inline-flex items-center justify-center gap-2 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold shadow-lg shadow-emerald-600/25 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>Konfirmasi Aktivasi via WhatsApp Admin</span>
          </a>

          <button
            type="button"
            onClick={onGoToDashboard}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 rounded-2xl bg-[#111827] hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold shadow-sm active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
          >
            <span>Masuk ke Dashboard Aplikasi</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );
}
