import React from 'react';
import { Sparkles } from 'lucide-react';

export function EmptyWorkspace() {
  return (
    <div className="hidden lg:flex bg-white/70 backdrop-blur-2xl border border-white/80 rounded-3xl p-10 shadow-[0_8px_32px_rgba(15,23,42,0.06)] flex-col items-center justify-center text-center min-h-[340px]">
      <div className="w-12 h-12 rounded-2xl bg-amber-100/80 border border-amber-200/80 flex items-center justify-center text-amber-800 mb-4">
        <Sparkles className="w-5 h-5" />
      </div>
      <h2 className="text-lg font-bold text-slate-900 tracking-tight">
        Skrip Jualan Anda Akan Tampil di Sini
      </h2>
      <p className="text-sm text-slate-600 mt-2 max-w-md leading-relaxed">
        Pilih foto produk atau tulis infonya di panel kiri, lalu tekan{' '}
        <span className="font-semibold text-slate-900">Buat Skrip Jualan Sekarang</span> untuk
        langsung mendapatkan skrip video, hook pembuka, caption, dan teleprompter.
      </p>
    </div>
  );
}
